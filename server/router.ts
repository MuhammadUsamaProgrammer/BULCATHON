import { createHash } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { describeConflict, findRegistrationConflicts } from '@/domain/registration/conflicts';
import { toIdentity } from '@/domain/registration/identity';
import type {
  QuoteInput,
  RegistrationRecord,
  RegistrationRequest,
} from '@/domain/registration/types';
import { type CouponInput, quoteWithCoupon } from '@/domain/registration/coupons';
import { quoteRegistration } from '@/domain/registration/fees';
import { inheritLeaderClassification } from '@/domain/registration/request';
import { applyDjNightRules } from '@/domain/registration/djTickets';
import { couponOperation, couponState } from './coupons';
import type { CompetitionId } from '@/domain/types';
import type { RegistrationSettingsUpdate } from '@/domain/admin/settings';
import type { SubmissionReceipt } from '@/services/contracts/registration';
import {
  assertSuperAdmin,
  readSettings,
  requireAdmin,
  requireOrganizer,
  updateSettings,
  verifyPayment,
} from './admin';
import { deleteDriveFile, downloadDriveFile, driveFolderId, uploadDriveFile } from './drive';
import {
  isProductionDeployment,
  missingServerConfig,
  readServerConfig,
  type ServerConfig,
  testRegistrationsAllowed,
} from './env';
import { screenshotFileName, sniffImageType } from './files';
import { firestore } from './firebase';
import { errorResponse, HttpError, httpError, json, okResponse, UNAVAILABLE_MESSAGE } from './http';
import { countQuery, isQuotaError, markCache, markQuotaExhausted, metered } from './monitor';
import { enforceRateLimit, resetLocalRateLimits } from './rateLimit';
import {
  countActiveHolds,
  deleteTestRegistrations,
  findReplay,
  ISO_TIMESTAMP,
  listConfirmedRegistrations,
  listRegistrationChanges,
  listRegistrations,
  liveContent,
  precheckSubmission,
  readLiveConfig,
  saveSubmission,
  screenshotFileId,
} from './store';
import { guestList, viewerRecord } from './viewerView';
import { grantViewer, listViewers, revokeViewer } from './viewers';

/** Largest accepted request; Vercel refuses bodies over 4.5 MB before this runs. */
const MAX_BODY_BYTES = 4.5 * 1024 * 1024;
const IDEMPOTENCY_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Context {
  config: ServerConfig;
  db: Firestore;
  now: () => Date;
}

/**
 * Public configuration cache. Three layers keep this, the most requested
 * endpoint, nearly free:
 * - Vercel's CDN caches the response for PUBLIC_CDN_SECONDS (plus as long
 *   again while it revalidates in the background), shared by every visitor;
 * - each server instance keeps its last answer for PUBLIC_CACHE_MS;
 * - concurrent requests on one instance share a single Firestore read.
 * A miss costs the config document plus two count() aggregations per capped
 * competition (about 1 read each), never a read per registration.
 *
 * The cache only decides what the public pages show. Every submission reads
 * the configuration and seat holds again inside its own transaction, so a
 * stale answer can never let a registration through. Errors are never cached.
 */
let publicCache: { at: number; body: unknown } | null = null;
let publicPending: Promise<unknown> | null = null;
/** Bumped by every invalidation, so a load that started before a change is not cached. */
let publicGeneration = 0;
const PUBLIC_CACHE_MS = 20_000;
const PUBLIC_CDN_SECONDS = 20;
export const PUBLIC_CACHE_CONTROL = `public, max-age=0, s-maxage=${PUBLIC_CDN_SECONDS}, stale-while-revalidate=${PUBLIC_CDN_SECONDS}`;

/** Drops this instance's cached public configuration after a change. */
function invalidatePublicConfig(): void {
  publicCache = null;
  publicPending = null;
  publicGeneration += 1;
}

/** Tests only: a fresh instance's caches (the emulator database is reset between tests). */
export function resetInstanceCaches(): void {
  invalidatePublicConfig();
  resetLocalRateLimits();
}

async function publicConfig(ctx: Context): Promise<unknown> {
  if (publicCache && Date.now() - publicCache.at < PUBLIC_CACHE_MS) {
    markCache('hit');
    return publicCache.body;
  }
  if (publicPending) {
    markCache('shared');
    return publicPending;
  }
  markCache('miss');
  const generation = publicGeneration;
  const pending = loadPublicConfig(ctx).then((body) => {
    if (generation === publicGeneration) publicCache = { at: Date.now(), body };
    return body;
  });
  publicPending = pending;
  void pending
    .finally(() => {
      if (publicPending === pending) publicPending = null;
    })
    .catch(() => undefined);
  return pending;
}

async function loadPublicConfig(ctx: Context): Promise<unknown> {
  const config = await readLiveConfig(ctx.db);
  const content = liveContent(config);
  const capped = content.competitions.filter((c) => c.capacity.cap !== null);
  const held = await Promise.all(capped.map((c) => countActiveHolds(ctx.db, c.id)));
  const soldOut: CompetitionId[] = capped
    .filter((competition, index) => (held[index] ?? 0) >= (competition.capacity.cap ?? Infinity))
    .map((competition) => competition.id);
  // Seat counts stay private (F06); only whether a capped competition is full.
  const body = {
    liveEnabled: config.liveEnabled,
    settings: {
      globalOpen: content.registration.globalOpen,
      deadline: content.registration.deadline,
      competitions: Object.fromEntries(
        content.competitions.map((c) => [
          c.id,
          { registrationOpen: c.registrationOpen, cap: null },
        ]),
      ),
    } satisfies RegistrationSettingsUpdate,
    soldOut,
  };
  return body;
}

function assertRequestShape(value: unknown): asserts value is RegistrationRequest {
  const v = value as Record<string, unknown> | null;
  const isObject = (x: unknown) => typeof x === 'object' && x !== null && !Array.isArray(x);
  const payment = v?.payment as Record<string, unknown> | undefined;
  const team = v?.team as Record<string, unknown> | null | undefined;
  if (
    !isObject(v) ||
    !isObject(v?.participant) ||
    !isObject(payment) ||
    !isObject(payment?.sender) ||
    !isObject(v?.acknowledgedQuote) ||
    !isObject(v?.extras) ||
    !(team === null || (isObject(team) && Array.isArray(team?.members)))
  ) {
    throw httpError(
      'validation',
      'The registration details are incomplete. Please reload and try again.',
    );
  }
}

async function readSubmission(request: Request) {
  const length = Number(request.headers.get('content-length') ?? '0');
  if (length > MAX_BODY_BYTES) {
    throw httpError(
      'validation',
      'The upload is too large. Use a payment screenshot of 4 MB or smaller.',
    );
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw httpError('validation', 'The registration could not be read. Please try again.');
  }
  const key = form.get('idempotencyKey');
  const raw = form.get('request');
  const file = form.get('screenshot');
  if (typeof key !== 'string' || !IDEMPOTENCY_KEY.test(key) || typeof raw !== 'string') {
    throw httpError('validation', 'The registration could not be read. Please try again.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw httpError('validation', 'The registration could not be read. Please try again.');
  }
  assertRequestShape(parsed);
  if (!(file instanceof File)) {
    throw httpError('validation', 'Some details need attention before you can submit.', {
      fieldErrors: { 'payment.screenshot': 'Payment screenshot is required.' },
    });
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImageType(bytes);
  if (!type) {
    throw httpError('validation', 'Some details need attention before you can submit.', {
      fieldErrors: { 'payment.screenshot': 'Upload a JPEG, PNG or WebP image of your payment.' },
    });
  }
  const request_: RegistrationRequest = {
    ...parsed,
    // Team members inherit the leader's university and fee tier; values sent
    // for them are never trusted (team university rule, 12 Dec 2026).
    team: parsed.team
      ? inheritLeaderClassification(parsed.team, parsed.participant, parsed.affiliation)
      : null,
    // The pitch deck is submitted after registration, not with it.
    pitch: null,
    payment: {
      // Only the sender name and transaction ID are kept: the amount due is
      // the server's own quote, never a figure sent by the browser.
      sender: {
        senderName: String(parsed.payment.sender.senderName ?? ''),
        transactionId: String(parsed.payment.sender.transactionId ?? ''),
      },
      screenshot: { name: file.name.slice(0, 120), size: bytes.length, type },
    },
  };
  const fingerprint = createHash('sha256')
    .update(JSON.stringify(parsed))
    .update(bytes)
    .digest('hex');
  return { key, request: request_, bytes, type, fingerprint };
}

function receipt(
  record: RegistrationRecord,
  content: ReturnType<typeof liveContent>,
): SubmissionReceipt {
  return {
    registrationId: record.id,
    competitionId: record.competitionId,
    itemLabel:
      record.mode === 'social_only'
        ? 'DJ Night ticket only'
        : (content.competitions.find((c) => c.id === record.competitionId)?.name ?? 'Competition'),
    amount: record.quote.total,
    status: record.status,
    emailTo: record.participant.email,
    emailDelivery: 'manual',
    isDemo: false,
  };
}

async function submit(request: Request, ctx: Context): Promise<Response> {
  await enforceRateLimit(ctx.db, ctx.config, request, 'submit');
  // Off the emulator, a submission carrying a token is refused before anything
  // is read or stored: test registrations cannot be created on a deployment.
  // On the emulator it must be the verified organizer, and becomes a test
  // registration accepted even while public registration is off.
  const hasToken = request.headers.has('authorization');
  if (hasToken && !testRegistrationsAllowed()) {
    throw httpError(
      'unauthorized',
      'Test registrations are not accepted. Sign out of the organizer area and register normally.',
    );
  }
  const organizerTest = hasToken ? (await requireAdmin(request, ctx.config), true) : false;
  const read = await readSubmission(request);
  const { key, bytes, type, fingerprint } = read;
  const config = await readLiveConfig(ctx.db);
  const content = liveContent(config);
  // Teammates' DJ Night tickets follow the server's rules: all of them when
  // the fee includes DJ Night, otherwise only explicit selections.
  const registration: RegistrationRequest = {
    ...read.request,
    team: applyDjNightRules(content, read.request, read.request.team),
  };

  const replay = await findReplay(ctx.db, key, fingerprint);
  if (replay) return okResponse(receipt(replay, content));

  await precheckSubmission(ctx.db, registration, ctx.now(), organizerTest, config);

  let fileId: string;
  try {
    const folder = await driveFolderId(ctx.config, ctx.db, 'screenshots');
    fileId = await uploadDriveFile(ctx.config, folder, screenshotFileName(key, type), type, bytes);
  } catch (error) {
    console.error('screenshot upload failed:', (error as Error).message);
    throw httpError(
      'unavailable',
      'We couldn’t upload your payment screenshot. Nothing was submitted — please try again.',
    );
  }

  try {
    const result = await saveSubmission(ctx.db, registration, {
      idempotencyKey: key,
      fingerprint,
      screenshotFileId: fileId,
      now: ctx.now,
      organizerTest,
    });
    if (result.replayed) await deleteDriveFile(ctx.config, fileId);
    invalidatePublicConfig();
    return okResponse(receipt(result.record, content), result.replayed ? 200 : 201);
  } catch (error) {
    // Nothing was saved, so the uploaded screenshot must not linger.
    const removed = await deleteDriveFile(ctx.config, fileId);
    if (!removed) console.error('orphaned screenshot could not be removed:', fileId);
    throw error;
  }
}

/** Fee preview with a discount code, priced and validated on the server. */
async function previewCoupon(request: Request, ctx: Context): Promise<Response> {
  await enforceRateLimit(ctx.db, ctx.config, request, 'check');
  const body = (await request.json().catch(() => null)) as
    (QuoteInput & { couponCode?: unknown }) | null;
  if (!body || typeof body.couponCode !== 'string') {
    throw httpError('validation', 'Enter a discount code.');
  }
  const content = liveContent(await readLiveConfig(ctx.db));
  const base = quoteRegistration(content, {
    mode: body.mode === 'social_only' ? 'social_only' : 'competition',
    affiliation: body.affiliation === 'outsider' ? 'outsider' : 'bulc',
    competitionId: body.competitionId ?? null,
    socialAddOn: body.socialAddOn === true,
    memberSocialAddOns:
      typeof body.memberSocialAddOns === 'number' ? body.memberSocialAddOns : undefined,
  });
  if (!base.ok) throw httpError('policy_unresolved', base.message);
  const { coupons, couponRegistrations } = await couponState(ctx.db, body.couponCode);
  const priced = quoteWithCoupon(base.quote, body.couponCode, coupons, {
    mode: body.mode === 'social_only' ? 'social_only' : 'competition',
    affiliation: body.affiliation === 'outsider' ? 'outsider' : 'bulc',
    competitionId: body.competitionId ?? null,
    now: ctx.now(),
    registrations: couponRegistrations,
  });
  if (!priced.ok) throw httpError('coupon_invalid', priced.message);
  return okResponse(priced.quote);
}

async function checkConflicts(request: Request, ctx: Context): Promise<Response> {
  await enforceRateLimit(ctx.db, ctx.config, request, 'check');
  const body = (await request.json().catch(() => null)) as {
    mode?: 'competition' | 'social_only';
    competitionId?: CompetitionId | null;
    participant?: { email?: string; phone?: string };
    team?: { members?: { name?: string; email?: string; phone?: string }[] } | null;
    socialAddOn?: boolean;
    memberTicketBuyers?: unknown[];
  } | null;
  if (!body?.participant || (body.mode !== 'competition' && body.mode !== 'social_only')) {
    throw httpError('validation', 'Invalid request.');
  }
  const people = [
    toIdentity('You', String(body.participant.email ?? ''), String(body.participant.phone ?? '')),
    ...(body.team?.members ?? []).slice(0, 10).map((member, index) =>
      toIdentity(
        `Member ${index + 2} (${
          String(member.name ?? '')
            .trim()
            .slice(0, 60) || 'unnamed'
        })`,
        String(member.email ?? ''),
        String(member.phone ?? ''),
      ),
    ),
  ];
  const keys = [
    ...new Set(
      people.flatMap((p) => [p.email ? `e:${p.email}` : null, p.phone ? `p:${p.phone}` : null]),
    ),
  ].filter((k): k is string => k !== null);
  const content = liveContent(await readLiveConfig(ctx.db));
  let related: RegistrationRecord[] = [];
  if (keys.length) {
    const snapshot = await ctx.db
      .collection('registrations')
      .where('identityKeys', 'array-contains-any', keys.slice(0, 30))
      .get();
    countQuery(snapshot.size);
    related = snapshot.docs.map((doc) => doc.data() as RegistrationRecord);
  }
  const name = (id: CompetitionId | null) =>
    content.competitions.find((c) => c.id === id)?.name ?? 'a competition';
  const conflicts = findRegistrationConflicts(content, related, {
    mode: body.mode,
    competitionId: body.competitionId ?? null,
    buysSocialTicket: body.socialAddOn === true,
    memberTicketBuyers: Array.isArray(body.memberTicketBuyers)
      ? body.memberTicketBuyers.slice(0, 10).map((value: unknown) => value === true)
      : [],
    people,
  });
  return okResponse([...new Set(conflicts.map((c) => describeConflict(c, name)))]);
}

const SYSTEM_CHECK_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

async function health(ctx: Context): Promise<Response> {
  const checks: Record<string, string> = {};
  try {
    await ctx.db.doc('health/check').set({ at: ctx.now().toISOString() });
    checks.firestore = 'ok';
  } catch (error) {
    checks.firestore = `failed: ${(error as Error).message.slice(0, 120)}`;
  }
  try {
    const folder = await driveFolderId(ctx.config, ctx.db, 'screenshots');
    await driveFolderId(ctx.config, ctx.db, 'submissions');
    // A real upload and delete with a tiny synthetic image proves the token,
    // the drive.file scope and the folder, without any participant data.
    const fileId = await uploadDriveFile(
      ctx.config,
      folder,
      'system-check-delete-me.png',
      'image/png',
      SYSTEM_CHECK_PNG,
    );
    checks.drive = (await deleteDriveFile(ctx.config, fileId))
      ? 'ok (test upload and delete)'
      : 'upload ok, but the test file could not be deleted';
  } catch (error) {
    checks.drive = `failed: ${(error as Error).message.slice(0, 120)}`;
  }
  const config = await readLiveConfig(ctx.db).catch(() => null);
  return okResponse({
    checks,
    production: isProductionDeployment(),
    liveEnabled: config?.liveEnabled ?? false,
  });
}

async function screenshot(id: string, ctx: Context): Promise<Response> {
  const fileId = await screenshotFileId(ctx.db, id);
  if (!fileId) throw httpError('not_found', 'No payment screenshot for this registration.');
  const file = await downloadDriveFile(ctx.config, fileId);
  if (!file?.body) throw httpError('not_found', 'The payment screenshot could not be found.');
  const type = file.headers.get('content-type') ?? 'application/octet-stream';
  if (!/^image\/(jpeg|png|webp)$/.test(type)) throw httpError('not_found', 'Unsupported file.');
  return new Response(file.body, {
    headers: {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
}

async function route(request: Request, ctx: Context): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  const method = request.method;

  if (method === 'GET' && path === '/api/public/config') {
    // Not personal data: the same answer for every visitor, so shared caches may keep it briefly.
    return json({ ok: true, data: await publicConfig(ctx) }, 200, {
      'Cache-Control': PUBLIC_CACHE_CONTROL,
    });
  }
  if (method === 'POST' && path === '/api/registrations') return submit(request, ctx);
  if (method === 'POST' && path === '/api/registrations/check') return checkConflicts(request, ctx);
  if (method === 'POST' && path === '/api/coupons/preview') return previewCoupon(request, ctx);

  if (path.startsWith('/api/admin/')) {
    const admin = await requireOrganizer(request, ctx.config);
    const viewer = admin.role === 'viewer';
    // Read-only routes, open to viewers with masked data.
    if (method === 'GET' && path === '/api/admin/session') {
      return okResponse({ displayName: admin.displayName, role: admin.role });
    }
    if (method === 'GET' && path === '/api/admin/registrations') {
      // `?since=<ISO time>`: only registrations created or changed after it,
      // for a dashboard refresh; without it, every registration (first load).
      const since = url.searchParams.get('since');
      if (since !== null && !ISO_TIMESTAMP.test(since)) {
        throw httpError('validation', 'Invalid refresh time.');
      }
      const records = since
        ? await listRegistrationChanges(ctx.db, since)
        : await listRegistrations(ctx.db);
      return okResponse(viewer ? records.map(viewerRecord) : records);
    }
    if (method === 'GET' && path === '/api/admin/dj-night-guests') {
      // The guest list admits confirmed registrations only, so only those are read.
      return okResponse(guestList(await listConfirmedRegistrations(ctx.db), viewer));
    }
    // Everything below changes data or exposes screenshots, coupons, settings,
    // diagnostics or accounts: super admin only (403 for viewers).
    assertSuperAdmin(admin);
    if (method === 'GET' && path === '/api/admin/health') return health(ctx);
    if (method === 'GET' && path === '/api/admin/viewers') {
      return okResponse(await listViewers(ctx.config));
    }
    if (method === 'POST' && path === '/api/admin/viewers') {
      const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
      return okResponse(await grantViewer(ctx.config, body?.email));
    }
    const viewerMatch = /^\/api\/admin\/viewers\/([A-Za-z0-9_-]{1,128})$/.exec(path);
    if (viewerMatch?.[1] && method === 'DELETE') {
      return okResponse(await revokeViewer(ctx.config, viewerMatch[1]));
    }
    const match = /^\/api\/admin\/registrations\/(BULC-[A-Z2-9]{8})\/(verify|screenshot)$/.exec(
      path,
    );
    if (match?.[1] && match[2] === 'verify' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        decision?: unknown;
        reason?: unknown;
      };
      const decided = await verifyPayment(ctx.db, match[1], body, admin, ctx.now());
      // A rejection frees a seat: the public "full" flag may change.
      invalidatePublicConfig();
      return okResponse(decided);
    }
    if (match?.[1] && match[2] === 'screenshot' && method === 'GET')
      return screenshot(match[1], ctx);
    if (path === '/api/admin/coupons' && method === 'GET') {
      return okResponse(await couponOperation(ctx.db, admin, ctx.now(), (s) => s.listCoupons()));
    }
    if (path === '/api/admin/coupons' && method === 'POST') {
      const body = (await request.json().catch(() => null)) as {
        input?: CouponInput;
        existingCode?: string | null;
      } | null;
      if (!body?.input) throw httpError('validation', 'Invalid coupon.');
      const input = body.input;
      return okResponse(
        await couponOperation(ctx.db, admin, ctx.now(), (s) =>
          s.saveCoupon(input, body.existingCode ?? null),
        ),
      );
    }
    const couponMatch = /^\/api\/admin\/coupons\/([A-Z0-9-]{3,24})\/(enabled|archive)$/.exec(path);
    if (couponMatch?.[1] && method === 'POST') {
      const code = couponMatch[1];
      const body = (await request.json().catch(() => ({}))) as { enabled?: unknown };
      return okResponse(
        await couponOperation(ctx.db, admin, ctx.now(), (s) =>
          couponMatch[2] === 'archive'
            ? s.archiveCoupon(code)
            : s.setCouponEnabled(code, body.enabled === true),
        ),
      );
    }
    if (path === '/api/admin/test-registrations' && method === 'DELETE') {
      // Emulator only: deployments never delete registrations in bulk.
      if (!testRegistrationsAllowed()) throw httpError('not_found', 'Not found.');
      const result = await deleteTestRegistrations(ctx.db, (fileId) =>
        deleteDriveFile(ctx.config, fileId),
      );
      invalidatePublicConfig();
      return okResponse(result);
    }
    if (path === '/api/admin/settings' && method === 'GET')
      return okResponse(await readSettings(ctx.db));
    if (path === '/api/admin/settings' && method === 'PUT') {
      const body = (await request.json().catch(() => null)) as RegistrationSettingsUpdate;
      const saved = await updateSettings(ctx.db, body, admin, ctx.now());
      invalidatePublicConfig();
      return okResponse(saved);
    }
  }
  return errorResponse({ code: 'not_found', message: 'Not found.' });
}

/** Entry point for every `/api/*` request. */
export async function handle(request: Request): Promise<Response> {
  const config = readServerConfig();
  if (!config) {
    console.error('server configuration missing:', missingServerConfig().join(', '));
    return errorResponse({ code: 'unavailable', message: UNAVAILABLE_MESSAGE });
  }
  // Same-origin only for writes: browsers send Origin on cross-site POSTs.
  const origin = request.headers.get('origin');
  if (request.method !== 'GET' && origin && origin !== new URL(request.url).origin) {
    return errorResponse({
      code: 'unauthorized',
      message: 'Cross-origin requests are not allowed.',
    });
  }
  return metered(request, async () => {
    try {
      return await route(request, { config, db: firestore(config), now: () => new Date() });
    } catch (error) {
      if (error instanceof HttpError) return errorResponse(error.body, error.headers);
      if (isQuotaError(error)) {
        // Firestore quota or rate exhausted: fail closed and tell clients
        // not to retry at once (retries would only add load).
        markQuotaExhausted();
        console.error('firestore quota exhausted (RESOURCE_EXHAUSTED)');
        return errorResponse(
          { code: 'unavailable', message: UNAVAILABLE_MESSAGE },
          { 'Retry-After': '60' },
        );
      }
      console.error('request failed:', error instanceof Error ? error.message : 'unknown error');
      return errorResponse({ code: 'unavailable', message: UNAVAILABLE_MESSAGE });
    }
  });
}

export { json };

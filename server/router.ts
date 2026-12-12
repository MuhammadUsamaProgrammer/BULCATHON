import { createHash } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { describeConflict, findRegistrationConflicts } from '@/domain/registration/conflicts';
import { toIdentity } from '@/domain/registration/identity';
import type { RegistrationRecord, RegistrationRequest } from '@/domain/registration/types';
import type { CompetitionId } from '@/domain/types';
import type { RegistrationSettingsUpdate } from '@/domain/admin/settings';
import type { SubmissionReceipt } from '@/services/contracts/registration';
import { readSettings, requireAdmin, updateSettings, verifyPayment } from './admin';
import { deleteDriveFile, downloadDriveFile, driveFolderId, uploadDriveFile } from './drive';
import {
  isProductionDeployment,
  missingServerConfig,
  readServerConfig,
  type ServerConfig,
} from './env';
import { screenshotFileName, sniffImageType } from './files';
import { firestore } from './firebase';
import { errorResponse, HttpError, httpError, json, okResponse, UNAVAILABLE_MESSAGE } from './http';
import { enforceRateLimit } from './rateLimit';
import {
  deleteTestRegistrations,
  findReplay,
  listRegistrations,
  liveContent,
  precheckSubmission,
  readLiveConfig,
  saveSubmission,
  screenshotFileId,
} from './store';

/** Largest accepted request; Vercel refuses bodies over 4.5 MB before this runs. */
const MAX_BODY_BYTES = 4.5 * 1024 * 1024;
const IDEMPOTENCY_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Context {
  config: ServerConfig;
  db: Firestore;
  now: () => Date;
}

let publicCache: { at: number; body: unknown } | null = null;
const PUBLIC_CACHE_MS = 30_000;

async function publicConfig(ctx: Context) {
  if (publicCache && Date.now() - publicCache.at < PUBLIC_CACHE_MS) return publicCache.body;
  const config = await readLiveConfig(ctx.db);
  const content = liveContent(config);
  const capped = content.competitions.filter((c) => c.capacity.cap !== null);
  const soldOut: CompetitionId[] = [];
  for (const competition of capped) {
    const snapshot = await ctx.db
      .collection('registrations')
      .where('competitionId', '==', competition.id)
      .get();
    const held = snapshot.docs.filter((doc) => {
      const status = doc.get('status') as string;
      return status === 'pending_verification' || status === 'confirmed';
    }).length;
    if (competition.capacity.cap !== null && held >= competition.capacity.cap)
      soldOut.push(competition.id);
  }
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
  publicCache = { at: Date.now(), body };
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
    pitch: null,
    payment: {
      ...parsed.payment,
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
  // A request carrying a token must be the verified organizer: it becomes a
  // test registration, accepted even while public registration is off.
  const organizerTest = request.headers.has('authorization')
    ? (await requireAdmin(request, ctx.config), true)
    : false;
  const { key, request: registration, bytes, type, fingerprint } = await readSubmission(request);
  const content = liveContent(await readLiveConfig(ctx.db));

  const replay = await findReplay(ctx.db, key, fingerprint);
  if (replay) return okResponse(receipt(replay, content));

  await precheckSubmission(ctx.db, registration, ctx.now(), organizerTest);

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
    publicCache = null;
    return okResponse(receipt(result.record, content), result.replayed ? 200 : 201);
  } catch (error) {
    // Nothing was saved, so the uploaded screenshot must not linger.
    const removed = await deleteDriveFile(ctx.config, fileId);
    if (!removed) console.error('orphaned screenshot could not be removed:', fileId);
    throw error;
  }
}

async function checkConflicts(request: Request, ctx: Context): Promise<Response> {
  await enforceRateLimit(ctx.db, ctx.config, request, 'check');
  const body = (await request.json().catch(() => null)) as {
    mode?: 'competition' | 'social_only';
    competitionId?: CompetitionId | null;
    participant?: { email?: string; phone?: string };
    team?: { members?: { name?: string; email?: string; phone?: string }[] } | null;
    socialAddOn?: boolean;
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
  const related = keys.length
    ? (
        await ctx.db
          .collection('registrations')
          .where('identityKeys', 'array-contains-any', keys.slice(0, 30))
          .get()
      ).docs.map((doc) => doc.data() as RegistrationRecord)
    : [];
  const name = (id: CompetitionId | null) =>
    content.competitions.find((c) => c.id === id)?.name ?? 'a competition';
  const conflicts = findRegistrationConflicts(content, related, {
    mode: body.mode,
    competitionId: body.competitionId ?? null,
    buysSocialTicket: body.socialAddOn === true,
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

  if (method === 'GET' && path === '/api/public/config') return okResponse(await publicConfig(ctx));
  if (method === 'POST' && path === '/api/registrations') return submit(request, ctx);
  if (method === 'POST' && path === '/api/registrations/check') return checkConflicts(request, ctx);

  if (path.startsWith('/api/admin/')) {
    const admin = await requireAdmin(request, ctx.config);
    if (method === 'GET' && path === '/api/admin/session') {
      return okResponse({ displayName: admin.displayName });
    }
    if (method === 'GET' && path === '/api/admin/health') return health(ctx);
    if (method === 'GET' && path === '/api/admin/registrations') {
      return okResponse(await listRegistrations(ctx.db));
    }
    const match = /^\/api\/admin\/registrations\/(BULC-[A-Z2-9]{8})\/(verify|screenshot)$/.exec(
      path,
    );
    if (match?.[1] && match[2] === 'verify' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        decision?: unknown;
        reason?: unknown;
      };
      return okResponse(await verifyPayment(ctx.db, match[1], body, admin, ctx.now()));
    }
    if (match?.[1] && match[2] === 'screenshot' && method === 'GET')
      return screenshot(match[1], ctx);
    if (path === '/api/admin/test-registrations' && method === 'DELETE') {
      const result = await deleteTestRegistrations(ctx.db, (fileId) =>
        deleteDriveFile(ctx.config, fileId),
      );
      publicCache = null;
      return okResponse(result);
    }
    if (path === '/api/admin/settings' && method === 'GET')
      return okResponse(await readSettings(ctx.db));
    if (path === '/api/admin/settings' && method === 'PUT') {
      const body = (await request.json().catch(() => null)) as RegistrationSettingsUpdate;
      const saved = await updateSettings(ctx.db, body, admin, ctx.now());
      publicCache = null;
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
  try {
    return await route(request, { config, db: firestore(config), now: () => new Date() });
  } catch (error) {
    if (error instanceof HttpError) return errorResponse(error.body);
    console.error('request failed:', error instanceof Error ? error.message : 'unknown error');
    return errorResponse({ code: 'unavailable', message: UNAVAILABLE_MESSAGE });
  }
}

export { json };

// @vitest-environment node
/**
 * End-to-end API tests against the Firestore and Auth emulators, with Google
 * Drive replaced by an in-memory fake. Run with `npm run test:server`, which
 * starts the emulators; skipped in the normal unit test run.
 */
import { generateKeyPairSync } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RegistrationRecord } from '@/domain/registration/types';
import { record as syntheticRecord } from '@/tests/registrationFactory';
import { lastMetrics } from './monitor';
import { LIMITS } from './rateLimit';
import { liveContent } from './store';
import { ctfRequest, launchpadRequest, PNG_BYTES } from './testRequests';

const EMULATOR = process.env.FIRESTORE_EMULATOR_HOST;
const AUTH_EMULATOR = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const PROJECT = 'demo-bulcathon';
const content = liveContent({ liveEnabled: true, settings: null });

const drive = {
  files: new Map<string, Uint8Array<ArrayBuffer>>(),
  uploads: 0,
  deletes: 0,
  failUpload: false,
};

function fakeDrive(realFetch: typeof fetch): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (!/googleapis\.com/.test(url) || /identitytoolkit|securetoken/.test(url)) {
      return realFetch(input, init);
    }
    const reply = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    if (url.startsWith('https://oauth2.googleapis.com/token')) {
      return reply({ access_token: 'fake-access-token', expires_in: 3600 });
    }
    if (url.includes('/upload/drive/v3/files')) {
      if (drive.failUpload) return reply({}, 500);
      drive.uploads += 1;
      const id = `file-${drive.uploads}`;
      drive.files.set(id, PNG_BYTES);
      return reply({ id });
    }
    const fileMatch = /\/drive\/v3\/files\/([^?]+)(\?.*)?$/.exec(url);
    if (fileMatch?.[1]) {
      const id = fileMatch[1];
      if (init?.method === 'DELETE') {
        drive.deletes += 1;
        drive.files.delete(id);
        return new Response(null, { status: 204 });
      }
      if (url.includes('alt=media')) {
        const bytes = drive.files.get(id);
        return bytes
          ? new Response(bytes, { headers: { 'Content-Type': 'image/png' } })
          : new Response(null, { status: 404 });
      }
      return reply({ id, trashed: false });
    }
    if (url.includes('/drive/v3/files')) return reply({ id: `folder-${Math.random()}` });
    return reply({}, 404);
  }) as typeof fetch;
}

async function signUp(email: string): Promise<{ idToken: string; localId: string }> {
  const response = await fetch(
    `http://${AUTH_EMULATOR}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'synthetic-password', returnSecureToken: true }),
    },
  );
  return (await response.json()) as { idToken: string; localId: string };
}

describe.skipIf(!EMULATOR || !AUTH_EMULATOR)('live API (emulators)', () => {
  let handle: (request: Request) => Promise<Response>;
  let resetInstanceCaches: () => void;
  let db: Firestore;
  let adminToken = '';
  let otherToken = '';
  let ipCounter = 0;

  beforeAll(async () => {
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const admin = await signUp('organizer@example.com');
    const other = await signUp('someone@example.com');
    adminToken = admin.idToken;
    otherToken = other.idToken;
    Object.assign(process.env, {
      FIREBASE_PROJECT_ID: PROJECT,
      GCLOUD_PROJECT: PROJECT,
      FIREBASE_CLIENT_EMAIL: 'test@demo-bulcathon.iam.gserviceaccount.com',
      FIREBASE_PRIVATE_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
      GOOGLE_CLIENT_ID: 'synthetic',
      GOOGLE_CLIENT_SECRET: 'synthetic',
      GOOGLE_REFRESH_TOKEN: 'synthetic',
      ADMIN_UID: admin.localId,
    });
    vi.stubGlobal('fetch', fakeDrive(globalThis.fetch));
    ({ handle, resetInstanceCaches } = await import('./router'));
    const { firestore } = await import('./firebase');
    const { readServerConfig } = await import('./env');
    const config = readServerConfig();
    if (!config) throw new Error('test configuration missing');
    db = firestore(config);
  }, 30_000);

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(async () => {
    await fetch(
      `http://${EMULATOR}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`,
      { method: 'DELETE' },
    );
    drive.files.clear();
    drive.uploads = 0;
    drive.deletes = 0;
    drive.failUpload = false;
    resetInstanceCaches();
    await db.doc('config/registration').set({ liveEnabled: true });
  });

  const ip = () => `198.51.100.${(ipCounter += 1)}`;

  function submit(
    body: ReturnType<typeof ctfRequest>,
    options: { key?: string; bytes?: Uint8Array<ArrayBuffer>; from?: string; token?: string } = {},
  ) {
    const form = new FormData();
    form.set('request', JSON.stringify(body));
    form.set('idempotencyKey', options.key ?? crypto.randomUUID());
    form.set(
      'screenshot',
      new File([options.bytes ?? PNG_BYTES], 'proof.png', { type: 'image/png' }),
    );
    return handle(
      new Request('https://bulcathon.test/api/registrations', {
        method: 'POST',
        body: form,
        headers: {
          'x-real-ip': options.from ?? ip(),
          ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
        },
      }),
    );
  }

  const adminGet = (path: string, token = adminToken) =>
    handle(
      new Request(`https://bulcathon.test${path}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }),
    );

  it('refuses real submissions until liveEnabled is switched on', async () => {
    await db.doc('config/registration').set({ liveEnabled: false });
    const response = await submit(ctfRequest(content));
    expect(response.status).toBe(409);
    expect(drive.uploads).toBe(0);
    expect((await db.collection('registrations').get()).size).toBe(0);
  });

  it('treats a missing or invalid liveEnabled as closed', async () => {
    for (const config of [{}, { liveEnabled: 'true' }, { liveEnabled: 1 }, { liveEnabled: null }]) {
      await db.doc('config/registration').set(config);
      expect((await submit(ctfRequest(content))).status).toBe(409);
    }
    await db.doc('config/registration').delete();
    expect((await submit(ctfRequest(content))).status).toBe(409);
    expect(drive.uploads).toBe(0);
    expect((await db.collection('registrations').get()).size).toBe(0);
  });

  it('runs the admin system check without touching registrations', async () => {
    const response = await adminGet('/api/admin/health');
    expect(response.status).toBe(200);
    const { data } = (await response.json()) as {
      data: { checks: Record<string, string>; liveEnabled: boolean };
    };
    expect(data.checks).toEqual({ firestore: 'ok', drive: 'ok (test upload and delete)' });
    expect(drive.files.size).toBe(0);
    expect((await adminGet('/api/admin/health', otherToken)).status).toBe(401);
  });

  it('lets only the organizer submit while closed, as deletable test registrations', async () => {
    await db.doc('config/registration').set({ liveEnabled: false });
    expect((await submit(ctfRequest(content), { token: otherToken })).status).toBe(401);
    expect((await submit(ctfRequest(content), { token: 'forged' })).status).toBe(401);
    expect((await submit(ctfRequest(content))).status).toBe(409);

    const created = await submit(ctfRequest(content), { token: adminToken });
    expect(created.status).toBe(201);
    const id = ((await created.json()) as { data: { registrationId: string } }).data.registrationId;
    expect((await db.doc(`registrations/${id}`).get()).get('isTest')).toBe(true);
    // The public switch is untouched.
    expect((await db.doc('config/registration').get()).get('liveEnabled')).toBe(false);

    // Screenshot retrieval and approval work on the test record.
    expect((await adminGet(`/api/admin/registrations/${id}/screenshot`)).status).toBe(200);
    const approve = await handle(
      new Request(`https://bulcathon.test/api/admin/registrations/${id}/verify`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: 'approve' }),
      }),
    );
    expect(approve.status).toBe(200);

    // A real registration (accepted once live) survives the clean-up.
    await db.doc('config/registration').set({ liveEnabled: true });
    const real = await submit(
      ctfRequest(content, {
        email: 'real.one@example.com',
        phone: '0300 9999999',
        transactionId: 'REAL-TXN-1',
      }),
    );
    expect(real.status).toBe(201);

    const cleanup = (token: string) =>
      handle(
        new Request('https://bulcathon.test/api/admin/test-registrations', {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }),
      );
    expect((await cleanup(otherToken)).status).toBe(401);
    const removed = await cleanup(adminToken);
    expect(((await removed.json()) as { data: unknown }).data).toEqual({
      deleted: 1,
      filesNotDeleted: 0,
    });
    const left = await db.collection('registrations').get();
    expect(left.size).toBe(1);
    expect(left.docs[0]?.get('isTest')).toBeUndefined();
    expect(drive.files.size).toBe(1);
    // The test's transaction ID can be used again.
    expect((await db.collection('transactions').get()).size).toBe(1);
    expect((await db.collection('idempotency').where('registrationId', '==', id).get()).size).toBe(
      0,
    );
  });

  it('refuses test registrations and their clean-up on every Vercel deployment', async () => {
    // One real registration and one emulator-only test record already exist.
    expect((await submit(ctfRequest(content))).status).toBe(201);
    await db.doc('config/registration').set({ liveEnabled: false });
    const test = ctfRequest(content, {
      email: 'organizer.test@example.com',
      phone: '0300 7654321',
      transactionId: 'TEST-TXN-0002',
    });
    expect((await submit(test, { token: adminToken })).status).toBe(201);
    await db.doc('config/registration').set({ liveEnabled: true });
    const uploads = drive.uploads;

    for (const deployment of ['production', 'preview']) {
      vi.stubEnv('VERCEL_ENV', deployment);
      try {
        const refused = await submit(
          ctfRequest(content, {
            email: 'refused.test@example.com',
            phone: '0300 1111111',
            transactionId: 'TEST-TXN-0003',
          }),
          { token: adminToken },
        );
        expect(refused.status).toBe(401);
        const cleanup = await handle(
          new Request('https://bulcathon.test/api/admin/test-registrations', {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${adminToken}` },
          }),
        );
        expect(cleanup.status).toBe(404);
        // Public registration keeps working on the deployment.
        const real = await submit(
          ctfRequest(content, {
            email: `real.${deployment}@example.com`,
            phone: deployment === 'production' ? '0300 2222222' : '0300 3333333',
            transactionId: `REAL-${deployment.toUpperCase()}`,
          }),
        );
        expect(real.status).toBe(201);
      } finally {
        vi.unstubAllEnvs();
      }
    }

    // Nothing was deleted: both earlier records and their screenshots remain.
    const records = await db.collection('registrations').get();
    expect(records.size).toBe(4);
    expect(records.docs.filter((doc) => doc.get('isTest') === true)).toHaveLength(1);
    expect(drive.uploads).toBe(uploads + 2);
    expect(drive.files.size).toBe(4);
    expect(drive.deletes).toBe(0);
  });

  it('saves a valid registration as pending with its screenshot in Drive', async () => {
    const response = await submit(ctfRequest(content));
    expect(response.status).toBe(201);
    const { data } = (await response.json()) as {
      data: { registrationId: string; status: string; isDemo: boolean };
    };
    expect(data.registrationId).toMatch(/^BULC-[A-Z2-9]{8}$/);
    expect(data).toMatchObject({ status: 'pending_verification', isDemo: false });
    const doc = (await db.doc(`registrations/${data.registrationId}`).get()).data();
    expect(doc).toMatchObject({ status: 'pending_verification', screenshotFileId: 'file-1' });
    expect(drive.uploads).toBe(1);
  });

  it('returns the same registration for a retried submission', async () => {
    const body = ctfRequest(content);
    const key = crypto.randomUUID();
    const first = (await (await submit(body, { key })).json()) as {
      data: { registrationId: string };
    };
    const again = await submit(body, { key });
    expect(again.status).toBe(200);
    expect(((await again.json()) as { data: { registrationId: string } }).data.registrationId).toBe(
      first.data.registrationId,
    );
    expect((await db.collection('registrations').get()).size).toBe(1);
    expect(drive.uploads).toBe(1);
  });

  it('allows a transaction ID once, even under concurrent submissions', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        submit(ctfRequest(content, { email: `racer${i}@example.com`, phone: `0300 70000${i}0` })),
      ),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect((await db.collection('registrations').get()).size).toBe(1);
    // Every screenshot uploaded for a refused submission was removed again.
    expect(drive.files.size).toBe(1);
  });

  it('never oversells a seat cap under concurrent submissions', async () => {
    await db.doc('config/registration').set({
      liveEnabled: true,
      settings: {
        globalOpen: true,
        deadline: null,
        competitions: { ctf: { registrationOpen: true, cap: 2 } },
      },
    });
    const results = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        submit(
          ctfRequest(content, {
            email: `seat${i}@example.com`,
            phone: `0300 80000${i}0`,
            transactionId: `SEAT-TXN-${i}`,
          }),
        ),
      ),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(2);
    expect((await db.collection('registrations').get()).size).toBe(2);
    expect(drive.files.size).toBe(2);
  });

  it('blocks a duplicate entry by the same person before uploading anything', async () => {
    await submit(ctfRequest(content));
    const again = await submit(ctfRequest(content, { transactionId: 'OTHER-TXN-9' }));
    expect(again.status).toBe(409);
    expect(((await again.json()) as { error: { code: string } }).error.code).toBe('duplicate');
    expect(drive.uploads).toBe(1);
  });

  it('rejects a file that is not really an image', async () => {
    const response = await submit(ctfRequest(content), {
      bytes: new TextEncoder().encode('%PDF-1.7 not an image'),
    });
    expect(response.status).toBe(422);
    expect(drive.uploads).toBe(0);
  });

  it('saves nothing when the screenshot upload fails', async () => {
    drive.failUpload = true;
    const response = await submit(ctfRequest(content));
    expect(response.status).toBe(503);
    expect((await db.collection('registrations').get()).size).toBe(0);
  });

  it('rate-limits repeated submissions from one network', async () => {
    const from = ip();
    const statuses: number[] = [];
    let last: Response | null = null;
    for (let i = 0; i <= LIMITS.submit.max; i += 1) {
      last = await submit(ctfRequest(content, { transactionId: `RL-TXN-${i}` }), { from });
      statuses.push(last.status);
    }
    expect(statuses.at(-1)).toBe(503);
    expect(Number(last?.headers.get('Retry-After'))).toBeGreaterThan(0);
    // Turned away in memory, before any database operation.
    expect(lastMetrics()).toMatchObject({ rateLimited: true, reads: 0, writes: 0 });
    // Another participant on a different network is unaffected.
    expect(
      (
        await submit(
          ctfRequest(content, {
            email: 'other.net@example.com',
            phone: '0300 4440001',
            transactionId: 'RL-OTHER-1',
          }),
        )
      ).status,
    ).toBe(201);
  });

  it('lets only the admin account read registrations and screenshots', async () => {
    const created = (await (await submit(ctfRequest(content))).json()) as {
      data: { registrationId: string };
    };
    const id = created.data.registrationId;
    expect((await adminGet('/api/admin/registrations', '')).status).toBe(401);
    expect((await adminGet('/api/admin/registrations', 'forged.token.value')).status).toBe(401);
    expect((await adminGet('/api/admin/registrations', otherToken)).status).toBe(401);

    const list = await adminGet('/api/admin/registrations');
    expect(list.status).toBe(200);
    const records = ((await list.json()) as { data: Record<string, unknown>[] }).data;
    expect(records).toHaveLength(1);
    expect(records[0]).not.toHaveProperty('screenshotFileId');
    expect(records[0]).not.toHaveProperty('identityKeys');

    const shot = await adminGet(`/api/admin/registrations/${id}/screenshot`);
    expect(shot.status).toBe(200);
    expect(shot.headers.get('content-type')).toBe('image/png');
    expect((await adminGet(`/api/admin/registrations/${id}/screenshot`, otherToken)).status).toBe(
      401,
    );
  });

  it('approves a payment once and requires a reason to reject', async () => {
    const created = (await (await submit(ctfRequest(content))).json()) as {
      data: { registrationId: string };
    };
    const verify = (body: unknown) =>
      handle(
        new Request(
          `https://bulcathon.test/api/admin/registrations/${created.data.registrationId}/verify`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          },
        ),
      );
    expect((await verify({ decision: 'reject', reason: ' ' })).status).toBe(422);
    const approved = await verify({ decision: 'approve' });
    expect(approved.status).toBe(200);
    expect(((await approved.json()) as { data: { status: string } }).data.status).toBe('confirmed');
    expect((await verify({ decision: 'approve' })).status).toBe(409);
  });

  it('saves settings for admins only and never switches live registration on', async () => {
    const put = (token: string) =>
      handle(
        new Request('https://bulcathon.test/api/admin/settings', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            globalOpen: false,
            deadline: null,
            competitions: {
              ctf: { registrationOpen: true, cap: 25, deadline: '2026-12-15T23:59:00+05:00' },
            },
            liveEnabled: true,
          }),
        }),
      );
    expect((await put(otherToken)).status).toBe(401);
    await db.doc('config/registration').set({ liveEnabled: false });
    expect((await put(adminToken)).status).toBe(200);
    const saved = (await db.doc('config/registration').get()).data();
    expect(saved?.liveEnabled).toBe(false);
    expect(saved?.settings.competitions.ctf.deadline).toBe('2026-12-15T23:59:00+05:00');
  });

  const send = (method: string, path: string, body?: unknown, token?: string) =>
    handle(
      new Request(`https://bulcathon.test${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-real-ip': ip(),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    );

  const coupon = (code: string, overrides: Record<string, unknown> = {}) => ({
    input: {
      code,
      type: 'fixed',
      value: 100,
      formats: 'all',
      tiers: ['bulc', 'outsider'],
      components: 'both',
      startsAt: null,
      endsAt: null,
      maxRedemptions: 1,
      enabled: true,
      note: 'Synthetic test code',
      ...overrides,
    },
    existingCode: null,
  });

  /** A CTF request using `code`, acknowledging the server's discounted total. */
  async function couponRequest(code: string, i: number) {
    const body = ctfRequest(content, {
      email: `coupon${i}@example.com`,
      phone: `0300 61000${i}0`,
      transactionId: `COUPON-TXN-${i}-${Math.random().toString(36).slice(2, 8)}`,
    });
    const preview = await send('POST', '/api/coupons/preview', {
      mode: 'competition',
      affiliation: 'bulc',
      competitionId: 'ctf',
      socialAddOn: false,
      couponCode: code,
    });
    const previewBody = (await preview.json()) as {
      data?: { total: number; configVersion: number };
      error?: unknown;
    };
    if (!previewBody.data) throw new Error(JSON.stringify(previewBody.error));
    const quote = previewBody.data;
    return {
      ...body,
      couponCode: code,
      acknowledgedQuote: { total: quote.total, configVersion: quote.configVersion },
    };
  }

  it('manages discount codes in Firestore and redeems them atomically', async () => {
    expect((await send('POST', '/api/admin/coupons', coupon('SAVE100'))).status).toBe(401);
    expect((await send('POST', '/api/admin/coupons', coupon('SAVE100'), otherToken)).status).toBe(
      401,
    );
    // No 100% codes.
    expect(
      (
        await send(
          'POST',
          '/api/admin/coupons',
          coupon('ALLFREE', { type: 'percentage', value: 100 }),
          adminToken,
        )
      ).status,
    ).not.toBe(200);
    expect((await db.doc('coupons/ALLFREE').get()).exists).toBe(false);

    expect((await send('POST', '/api/admin/coupons', coupon('SAVE100'), adminToken)).status).toBe(
      200,
    );
    expect((await db.doc('coupons/SAVE100').get()).get('value')).toBe(100);

    const base = ctfRequest(content).acknowledgedQuote.total;
    const preview = await send('POST', '/api/coupons/preview', {
      mode: 'competition',
      affiliation: 'bulc',
      competitionId: 'ctf',
      socialAddOn: false,
      couponCode: 'save100',
    });
    expect(((await preview.json()) as { data: { total: number } }).data.total).toBe(base - 100);

    // A fixed code worth more than the fee would make it free: refused.
    await send('POST', '/api/admin/coupons', coupon('HUGE', { value: 100000 }), adminToken);
    const huge = await send('POST', '/api/coupons/preview', {
      mode: 'competition',
      affiliation: 'bulc',
      competitionId: 'ctf',
      socialAddOn: false,
      couponCode: 'HUGE',
    });
    expect(huge.status).toBe(422);

    // A discount the browser computes on its own is never accepted.
    const forged = ctfRequest(content, { transactionId: 'FORGED-TXN-1' });
    forged.acknowledgedQuote = { ...forged.acknowledgedQuote, total: base - 100 };
    expect((await submit(forged)).status).toBe(409);

    // Four people race for a single-use code: exactly one gets it.
    const bodies = await Promise.all([0, 1, 2, 3].map((i) => couponRequest('SAVE100', i)));
    const results = await Promise.all(bodies.map((body) => submit(body)));
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.filter((r) => r.status === 422)).toHaveLength(3);
    const used = await db
      .collection('registrations')
      .where('quote.discount.code', '==', 'SAVE100')
      .get();
    expect(used.size).toBe(1);
    expect(used.docs[0]?.get('quote.total')).toBe(base - 100);

    // Rejecting that registration releases the use.
    const reject = await send(
      'POST',
      `/api/admin/registrations/${used.docs[0]?.id}/verify`,
      { decision: 'reject', reason: 'Synthetic test rejection.' },
      adminToken,
    );
    expect(reject.status).toBe(200);
    expect((await submit(await couponRequest('SAVE100', 5))).status).toBe(201);

    // A disabled code is refused at submission.
    expect(
      (await send('POST', '/api/admin/coupons/HUGE/enabled', { enabled: false }, adminToken))
        .status,
    ).toBe(200);
    expect((await db.doc('coupons/HUGE').get()).get('enabled')).toBe(false);
    const list = await adminGet('/api/admin/coupons');
    expect(((await list.json()) as { data: unknown[] }).data).toHaveLength(2);
  });

  it('releases a code’s use when organizer test registrations are deleted', async () => {
    await send('POST', '/api/admin/coupons', coupon('ONCE'), adminToken);
    await db.doc('config/registration').set({ liveEnabled: false });
    const second = await couponRequest('ONCE', 2);
    expect((await submit(await couponRequest('ONCE', 1), { token: adminToken })).status).toBe(201);
    expect((await submit(second, { token: adminToken })).status).toBe(422);
    await send('DELETE', '/api/admin/test-registrations', undefined, adminToken);
    expect((await submit(await couponRequest('ONCE', 3), { token: adminToken })).status).toBe(201);
  });

  it('opens Launchpad Live without a pitch deck, priced by the team leader alone', async () => {
    const cases = [
      { affiliation: 'bulc', members: 0, fee: 1000 },
      { affiliation: 'bulc', members: 3, fee: 1000 },
      { affiliation: 'outsider', members: 1, fee: 2500 },
      { affiliation: 'outsider', members: 3, fee: 2500 },
    ] as const;
    for (const [n, c] of cases.entries()) {
      const body = launchpadRequest(content, {
        affiliation: c.affiliation,
        members: c.members,
        email: `leader${n}@example.com`,
        phone: `0300 44400${n}0`,
        transactionId: `LP-TXN-${n}`,
      });
      // Member-level university and tier sent by a browser are not trusted.
      const forged = {
        ...body,
        team: body.team && {
          ...body.team,
          members: body.team.members.map((m, i) => ({
            ...m,
            email: `mate${n}${i}@example.com`,
            phone: `0311 55${n}${i}000`,
            university: 'Forged University',
            affiliation: c.affiliation === 'bulc' ? ('outsider' as const) : ('bulc' as const),
          })),
        },
      };
      const response = await submit(forged);
      expect(response.status).toBe(201);
      const id = ((await response.json()) as { data: { registrationId: string } }).data
        .registrationId;
      const stored = (await db.doc(`registrations/${id}`).get()).data();
      expect(stored?.quote.total).toBe(c.fee);
      expect(stored?.pitch).toBeNull();
      for (const mate of stored?.team.members ?? []) {
        expect(mate).toMatchObject({
          affiliation: c.affiliation,
          university: body.participant.university,
        });
      }
    }
  });

  it('prices and stores individual DJ Night tickets per team member, once per person', async () => {
    const team = (
      affiliation: 'bulc' | 'outsider',
      n: number,
      leader: boolean,
      picks: unknown[],
      total: number,
    ) => {
      const body = launchpadRequest(content, {
        affiliation,
        members: picks.length,
        email: `dj-lead${n}@example.com`,
        phone: `0300 66600${n}0`,
        transactionId: `DJ-TXN-${n}`,
      });
      return {
        ...body,
        socialAddOn: leader,
        team: body.team && {
          ...body.team,
          members: body.team.members.map((m, i) => ({
            ...m,
            email: `dj-mate${n}${i}@example.com`,
            phone: `0311 66${n}${i}000`,
            // Cast: a browser may send any JSON value here.
            djNight: picks[i] as boolean,
          })),
        },
        acknowledgedQuote: { ...body.acknowledgedQuote, total },
      };
    };
    const stored = async (response: Response) => {
      expect(response.status).toBe(201);
      const id = ((await response.json()) as { data: { registrationId: string } }).data
        .registrationId;
      return (await db.doc(`registrations/${id}`).get()).data();
    };

    // Bahria team of 4, leader + one member selected: 1,000 + 2 × 500. A
    // non-boolean value is not a selection.
    const bahria = await stored(await submit(team('bulc', 1, true, [false, true, 'yes'], 2000)));
    expect(bahria?.quote.total).toBe(2000);
    expect(bahria?.socialEntitlement).toBe('addon');
    expect(bahria?.team.members.map((m: { djNight: boolean }) => m.djNight)).toEqual([
      false,
      true,
      false,
    ]);

    // A browser total that leaves out a selected member is refused.
    const short = await submit(team('bulc', 2, false, [true, true, false], 500));
    expect(((await short.json()) as { error: { code: string } }).error.code).toBe('quote_changed');

    // External team of 4: 2,500, a pass for every member whatever was sent.
    const external = await stored(
      await submit(team('outsider', 3, false, [false, false, false], 2500)),
    );
    expect(external?.quote.total).toBe(2500);
    expect(external?.team.members.map((m: { djNight: boolean }) => m.djNight)).toEqual([
      true,
      true,
      true,
    ]);

    // Two simultaneous DJ Night-only purchases by the selected Bahria member:
    // at most one succeeds, and here none, because they already hold a ticket.
    const djOnly = (i: number) => {
      const base = ctfRequest(content, {
        email: 'dj-mate11@example.com',
        phone: '0311 6611000',
        transactionId: `DJ-ONLY-${i}`,
      });
      return {
        ...base,
        mode: 'social_only' as const,
        competitionId: null,
        participant: { ...base.participant, department: '', semester: '' },
        acknowledgedQuote: { ...base.acknowledgedQuote, total: 500 },
      };
    };
    const raced = await Promise.all([submit(djOnly(1)), submit(djOnly(2))]);
    expect(raced.map((r) => r.status)).toEqual([409, 409]);
    // An unselected teammate (member 3 of the Bahria team) may still buy one, once.
    const free = (i: number) => ({
      ...djOnly(i),
      participant: {
        ...djOnly(i).participant,
        email: 'dj-mate12@example.com',
        phone: '0311 6612000',
      },
    });
    const once = await Promise.all([submit(free(3)), submit(free(4))]);
    expect(once.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('refuses cross-origin writes', async () => {
    const response = await handle(
      new Request('https://bulcathon.test/api/registrations', {
        method: 'POST',
        headers: { Origin: 'https://evil.example' },
        body: '{}',
      }),
    );
    expect(response.status).toBe(401);
  });

  describe('read-only viewers', () => {
    const json = async <T>(response: Response) => ((await response.json()) as { data: T }).data;

    /** A new Firebase account, granted the viewer role by the super admin. */
    async function viewer() {
      const email = `viewer.${crypto.randomUUID().slice(0, 8)}@example.com`;
      const account = await signUp(email);
      const granted = await send('POST', '/api/admin/viewers', { email }, adminToken);
      expect(granted.status).toBe(200);
      return { token: account.idToken, uid: account.localId, email };
    }

    async function seed() {
      const outsider = launchpadRequest(content, {
        affiliation: 'outsider',
        members: 1,
        email: 'leader.outside@example.com',
        phone: '0300 5556667',
        transactionId: 'TXN-SECRET-7788',
      });
      const created = await submit(outsider);
      expect(created.status).toBe(201);
      return (await json<{ registrationId: string }>(created)).registrationId;
    }

    it('keeps the super admin’s full access and reports each role', async () => {
      const { token } = await viewer();
      expect(await json(await adminGet('/api/admin/session'))).toMatchObject({
        role: 'super_admin',
      });
      expect(await json(await adminGet('/api/admin/session', token))).toMatchObject({
        role: 'viewer',
      });
      const id = await seed();
      const [record] = await json<{ participant: { cnic: string; email: string } }[]>(
        await adminGet('/api/admin/registrations'),
      );
      expect(record?.participant.cnic).toBe('3520212345670');
      expect(record?.participant.email).toBe('leader.outside@example.com');
      expect((await adminGet(`/api/admin/registrations/${id}/screenshot`)).status).toBe(200);
      expect((await adminGet('/api/admin/health')).status).toBe(200);
      expect((await adminGet('/api/admin/viewers')).status).toBe(200);
    });

    it('lets a viewer read masked registrations and the guest list only', async () => {
      const { token } = await viewer();
      const id = await seed();
      const list = await adminGet('/api/admin/registrations', token);
      expect(list.status).toBe(200);
      const text = JSON.stringify(await json(list));
      expect(text).toContain(id);
      for (const secret of [
        '3520212345670',
        '35202-1234567-0',
        'leader.outside@example.com',
        '5556667',
        'TXN-SECRET-7788',
        'proof.png',
        'screenshotFileId',
      ]) {
        expect(text).not.toContain(secret);
      }
      expect((await adminGet('/api/admin/dj-night-guests', token)).status).toBe(200);
    });

    it('gives guest CNICs in full to the super admin and masked to viewers', async () => {
      const { token } = await viewer();
      const id = await seed();
      await db
        .doc(`registrations/${id}`)
        .update({ status: 'confirmed', socialEntitlement: 'addon' });
      interface Guest {
        registrationId: string;
        role: string;
        cnic: string;
      }
      const leader = (guests: Guest[]) =>
        guests.find((g) => g.registrationId === id && g.role === 'registrant');
      const full = await json<Guest[]>(await adminGet('/api/admin/dj-night-guests'));
      expect(leader(full)?.cnic).toBe('3520212345670');
      const masked = await adminGet('/api/admin/dj-night-guests', token);
      expect(masked.headers.get('cache-control')).toBe('no-store');
      const guests = await json<Guest[]>(masked);
      expect(leader(guests)?.cnic).toBe('•••••-••••567-0');
      const text = JSON.stringify(guests);
      for (const secret of ['3520212345670', '35202-1234567-0']) {
        expect(text).not.toContain(secret);
      }
    });

    it('refuses every change, screenshot, coupon, setting, diagnostic and account call', async () => {
      const { token } = await viewer();
      const id = await seed();
      const before = (await db.doc(`registrations/${id}`).get()).data();
      const calls: [string, string, unknown?][] = [
        ['POST', `/api/admin/registrations/${id}/verify`, { decision: 'approve' }],
        ['POST', `/api/admin/registrations/${id}/verify`, { decision: 'reject', reason: 'x' }],
        ['GET', `/api/admin/registrations/${id}/screenshot`],
        ['GET', '/api/admin/coupons'],
        ['POST', '/api/admin/coupons', coupon('VIEWER1')],
        ['POST', '/api/admin/coupons/VIEWER1/enabled', { enabled: false }],
        ['POST', '/api/admin/coupons/VIEWER1/archive', {}],
        ['GET', '/api/admin/settings'],
        ['PUT', '/api/admin/settings', { globalOpen: false, competitions: {} }],
        ['GET', '/api/admin/health'],
        ['GET', '/api/admin/viewers'],
        ['POST', '/api/admin/viewers', { email: 'someone@example.com' }],
        ['DELETE', '/api/admin/test-registrations'],
      ];
      for (const [method, path, body] of calls) {
        expect((await send(method, path, body, token)).status, `${method} ${path}`).toBe(403);
      }
      expect((await db.doc(`registrations/${id}`).get()).data()).toEqual(before);
      expect((await db.collection('coupons').get()).size).toBe(0);
      expect((await db.doc('config/registration').get()).get('liveEnabled')).toBe(true);
      // A viewer cannot submit an organizer test registration either.
      expect((await submit(ctfRequest(content), { token })).status).toBe(403);
    });

    it('refuses signed-out, unknown and forged-role accounts', async () => {
      const forgedEmail = `forged.${crypto.randomUUID().slice(0, 8)}@example.com`;
      const forged = await signUp(forgedEmail);
      // A claim with the wrong value, as if set elsewhere, grants nothing.
      const { adminAuth } = await import('./firebase');
      const { readServerConfig } = await import('./env');
      const config = readServerConfig();
      if (!config) throw new Error('config');
      await adminAuth(config).setCustomUserClaims(forged.localId, {
        bulcathonRole: 'super_admin',
        role: 'admin',
        admin: true,
      });
      for (const token of [undefined, otherToken, forged.idToken, 'forged']) {
        const response = await handle(
          new Request('https://bulcathon.test/api/admin/registrations', {
            headers: {
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
              'X-Role': 'super_admin',
              'X-Bulcathon-Role': 'viewer',
            },
          }),
        );
        expect(response.status).toBe(401);
      }
      // A role in the request body is ignored.
      const grant = await send(
        'POST',
        '/api/admin/viewers',
        { email: forgedEmail, role: 'super_admin' },
        otherToken,
      );
      expect(grant.status).toBe(401);
    });

    it('enforces a revoked or disabled viewer on the next request', async () => {
      const revoked = await viewer();
      expect((await adminGet('/api/admin/registrations', revoked.token)).status).toBe(200);
      expect(
        (await send('DELETE', `/api/admin/viewers/${revoked.uid}`, undefined, adminToken)).status,
      ).toBe(200);
      expect((await adminGet('/api/admin/registrations', revoked.token)).status).toBe(401);
      const listed = await json<{ uid: string }[]>(await adminGet('/api/admin/viewers'));
      expect(listed.some((account) => account.uid === revoked.uid)).toBe(false);

      const disabled = await viewer();
      const { adminAuth } = await import('./firebase');
      const { readServerConfig } = await import('./env');
      const config = readServerConfig();
      if (!config) throw new Error('config');
      await adminAuth(config).updateUser(disabled.uid, { disabled: true });
      expect((await adminGet('/api/admin/registrations', disabled.token)).status).toBe(401);
    });

    it('lets only the super admin manage viewers, never the super admin account', async () => {
      expect(
        (await send('POST', '/api/admin/viewers', { email: 'organizer@example.com' }, adminToken))
          .status,
      ).toBe(422);
      expect(
        (await send('POST', '/api/admin/viewers', { email: 'nobody.here@example.com' }, adminToken))
          .status,
      ).toBe(404);
      expect(
        (await send('POST', '/api/admin/viewers', { email: 'not an email' }, adminToken)).status,
      ).toBe(422);
      const first = await viewer();
      const second = await viewer();
      const listed = await json<{ uid: string }[]>(await adminGet('/api/admin/viewers'));
      expect(listed.map((account) => account.uid)).toEqual(
        expect.arrayContaining([first.uid, second.uid]),
      );
      // A viewer cannot promote or remove anyone, including themselves.
      expect(
        (await send('DELETE', `/api/admin/viewers/${second.uid}`, undefined, first.token)).status,
      ).toBe(403);
    });

    it('keeps public registration open while viewers exist', async () => {
      await viewer();
      expect((await submit(ctfRequest(content))).status).toBe(201);
      const config = await (
        await handle(new Request('https://bulcathon.test/api/public/config'))
      ).json();
      expect((config as { data: { liveEnabled: boolean } }).data.liveEnabled).toBe(true);
    });
  });

  describe('Firestore read economy', () => {
    const json = async <T>(response: Response) => ((await response.json()) as { data: T }).data;
    let seq = 0;
    const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    /** A registration ID in the server's format (`BULC-` + 8 of its letters and digits). */
    const seedId = (n: number) => {
      let code = '';
      for (let v = n; code.length < 8; v = Math.floor(v / ALPHABET.length)) {
        code = ALPHABET[v % ALPHABET.length] + code;
      }
      return `BULC-${code}`;
    };

    /** Synthetic registrations written straight to the emulator (never production). */
    async function seedRecords(
      count: number,
      overrides: Partial<RegistrationRecord> = {},
    ): Promise<string[]> {
      const batch = db.batch();
      const ids: string[] = [];
      for (let i = 0; i < count; i += 1) {
        seq += 1;
        const id = seedId(seq);
        const at = new Date(Date.UTC(2026, 11, 1, 0, 0, seq)).toISOString();
        ids.push(id);
        batch.set(
          db.doc(`registrations/${id}`),
          syntheticRecord({
            id,
            createdAt: at,
            competitionId: 'ctf',
            isDemo: false,
            history: [{ status: 'pending_verification', at, actor: 'Registrant', note: null }],
            participant: {
              ...syntheticRecord().participant,
              email: `seed${seq}@example.com`,
              phone: `0301 ${String(1_000_000 + seq)}`,
            },
            ...overrides,
          }),
        );
      }
      await batch.commit();
      return ids;
    }

    const capCtf = (cap: number) =>
      db.doc('config/registration').set({
        liveEnabled: true,
        settings: {
          globalOpen: true,
          deadline: null,
          competitions: { ctf: { registrationOpen: true, cap } },
        },
      });

    const publicConfig = () => handle(new Request('https://bulcathon.test/api/public/config'));

    it('answers public configuration with counts, not a read per registration', async () => {
      await capCtf(60);
      await seedRecords(60);
      const response = await publicConfig();
      expect(response.headers.get('cache-control')).toMatch(/public.*s-maxage=\d+/);
      expect((await json<{ soldOut: string[] }>(response)).soldOut).toEqual(['ctf']);
      // Config document + two count() aggregations, whatever the number of registrations.
      expect(lastMetrics()).toMatchObject({ cache: 'miss', reads: 3 });

      await publicConfig();
      expect(lastMetrics()).toMatchObject({ cache: 'hit', reads: 0 });
    });

    it('shares one Firestore read between concurrent public requests', async () => {
      await capCtf(10);
      const responses = await Promise.all(Array.from({ length: 5 }, publicConfig));
      expect(responses.every((r) => r.status === 200)).toBe(true);
      const all = await Promise.all(responses.map((r) => json<{ soldOut: string[] }>(r)));
      expect(all.every((data) => data.soldOut.length === 0)).toBe(true);
    });

    it('counts only pending and confirmed entries as seat holds', async () => {
      await capCtf(3);
      await seedRecords(2);
      await seedRecords(5, { status: 'rejected' });
      expect((await json<{ soldOut: string[] }>(await publicConfig())).soldOut).toEqual([]);
      resetInstanceCaches();
      await seedRecords(1, { status: 'confirmed' });
      expect((await json<{ soldOut: string[] }>(await publicConfig())).soldOut).toEqual(['ctf']);
    });

    it('never lets shared caches keep an error or an admin answer', async () => {
      const response = await adminGet('/api/admin/registrations?since=not-a-time');
      expect(response.status).toBe(422);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect((await adminGet('/api/admin/registrations')).headers.get('cache-control')).toBe(
        'no-store',
      );
    });

    it('prices and saves a submission without reading the competition’s registrations', async () => {
      await capCtf(500);
      await seedRecords(120);
      expect((await submit(ctfRequest(content))).status).toBe(201);
      const metrics = lastMetrics();
      expect(metrics?.status).toBe(201);
      // Rate limit, config, idempotency, identity, transaction ID and locks,
      // twice (pre-check and transaction): bounded, independent of the 120.
      expect(metrics?.reads).toBeLessThanOrEqual(25);
    });

    it('still refuses a seat over the cap with counted holds', async () => {
      await capCtf(3);
      await seedRecords(3);
      const response = await submit(ctfRequest(content));
      expect(response.status).toBe(409);
      expect(((await response.json()) as { error: { code: string } }).error.code).toBe('sold_out');
      expect(drive.uploads).toBe(0);
    });

    it('refreshes the dashboard with only new or changed registrations', async () => {
      // An uncapped competition, so the CTF entry below still has a seat.
      await seedRecords(40, { competitionId: 'cloud-quest' });
      const all = await json<RegistrationRecord[]>(await adminGet('/api/admin/registrations'));
      expect(all).toHaveLength(40);
      expect(lastMetrics()?.reads).toBe(40);

      const since = new Date().toISOString();
      const nothing = await json<RegistrationRecord[]>(
        await adminGet(`/api/admin/registrations?since=${encodeURIComponent(since)}`),
      );
      expect(nothing).toEqual([]);
      // An empty result bills one read per query.
      expect(lastMetrics()?.reads).toBe(2);

      const created = await json<{ registrationId: string }>(await submit(ctfRequest(content)));
      const decided = await send(
        'POST',
        `/api/admin/registrations/${all[0]?.id}/verify`,
        { decision: 'approve' },
        adminToken,
      );
      expect(decided.status).toBe(200);
      const changes = await json<RegistrationRecord[]>(
        await adminGet(`/api/admin/registrations?since=${encodeURIComponent(since)}`),
      );
      expect(changes.map((r) => r.id).sort()).toEqual([all[0]?.id, created.registrationId].sort());
      expect(changes.find((r) => r.id === all[0]?.id)?.status).toBe('confirmed');
      expect(changes[0]).not.toHaveProperty('updatedAt');
      expect(changes[0]).not.toHaveProperty('identityKeys');
      expect(lastMetrics()?.reads).toBe(2);
    });

    it('refuses a malformed refresh time and unauthenticated refreshes', async () => {
      expect((await adminGet('/api/admin/registrations?since=yesterday')).status).toBe(422);
      expect(
        (
          await adminGet(
            `/api/admin/registrations?since=${encodeURIComponent(new Date().toISOString())}`,
            '',
          )
        ).status,
      ).toBe(401);
    });

    it('builds the DJ Night guest list from confirmed registrations only', async () => {
      await seedRecords(30, { socialEntitlement: 'addon' });
      await seedRecords(2, { status: 'confirmed', socialEntitlement: 'addon' });
      const guests = await json<unknown[]>(await adminGet('/api/admin/dj-night-guests'));
      expect(guests).toHaveLength(2);
      expect(lastMetrics()?.reads).toBe(2);
    });

    it('lists discount codes reading only registrations that used one', async () => {
      await seedRecords(50);
      expect((await adminGet('/api/admin/coupons')).status).toBe(200);
      // Coupons (empty query: 1) + discounted registrations (empty: 1) + config (1).
      expect(lastMetrics()?.reads).toBe(3);
    });

    it('checks a new cap against counted holds when settings are saved', async () => {
      await seedRecords(4);
      const save = (cap: number) =>
        send(
          'PUT',
          '/api/admin/settings',
          {
            globalOpen: true,
            deadline: null,
            competitions: { ctf: { registrationOpen: true, cap, deadline: null } },
          },
          adminToken,
        );
      const tooLow = await save(3);
      expect(tooLow.status).toBe(422);
      expect(
        ((await tooLow.json()) as { error: { fieldErrors: Record<string, string> } }).error
          .fieldErrors['cap.ctf'],
      ).toMatch(/4 entries already hold seats/);
      expect((await save(4)).status).toBe(200);
      expect(lastMetrics()?.reads).toBeLessThanOrEqual(4);
    });
  });
});

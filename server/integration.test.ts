// @vitest-environment node
/**
 * End-to-end API tests against the Firestore and Auth emulators, with Google
 * Drive replaced by an in-memory fake. Run with `npm run test:server`, which
 * starts the emulators; skipped in the normal unit test run.
 */
import { generateKeyPairSync } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { liveContent } from './store';
import { ctfRequest, launchpadRequest, PNG_BYTES, pdfBytes } from './testRequests';

const EMULATOR = process.env.FIRESTORE_EMULATOR_HOST;
const AUTH_EMULATOR = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const PROJECT = 'demo-bulcathon';
const content = liveContent({ liveEnabled: true, settings: null });

const drive = {
  files: new Map<string, Uint8Array<ArrayBuffer>>(),
  /** Resumable upload sessions: declared size and the bytes received so far. */
  sessions: new Map<string, { size: number; received: Uint8Array<ArrayBuffer>[] }>(),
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
    const session = /upload_id=([\w-]+)/.exec(url)?.[1];
    if (session) {
      const state = drive.sessions.get(session);
      if (!state || init?.method !== 'PUT') return reply({}, 404);
      state.received.push(new Uint8Array(init.body as Uint8Array));
      const total = state.received.reduce((sum, chunk) => sum + chunk.length, 0);
      if (total < state.size) return new Response(null, { status: 308 });
      drive.uploads += 1;
      const id = `file-${drive.uploads}`;
      drive.files.set(id, new Uint8Array(await new Blob(state.received).arrayBuffer()));
      drive.sessions.delete(session);
      return reply({ id });
    }
    if (url.includes('uploadType=resumable')) {
      const id = `session-${drive.sessions.size + 1}-${Math.random().toString(36).slice(2)}`;
      const size = Number(new Headers(init?.headers).get('x-upload-content-length'));
      drive.sessions.set(id, { size, received: [] });
      return new Response(null, {
        status: 200,
        headers: {
          Location: `https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=${id}`,
        },
      });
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
    ({ handle } = await import('./router'));
    const { firestore } = await import('./firebase');
    const { readServerConfig } = await import('./env');
    const config = readServerConfig();
    if (!config) throw new Error('test configuration missing');
    db = firestore(config);
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(async () => {
    await fetch(
      `http://${EMULATOR}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`,
      { method: 'DELETE' },
    );
    drive.files.clear();
    drive.sessions.clear();
    drive.uploads = 0;
    drive.deletes = 0;
    drive.failUpload = false;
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
    for (let i = 0; i < 9; i += 1) {
      statuses.push(
        (await submit(ctfRequest(content, { transactionId: `RL-TXN-${i}` }), { from })).status,
      );
    }
    expect(statuses.at(-1)).toBe(503);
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

  /** Uploads `bytes` in chunks the way the browser does; returns the upload ID. */
  async function uploadPitch(
    name: string,
    bytes: Uint8Array<ArrayBuffer>,
    options: { token?: string; kind?: string } = {},
  ): Promise<string> {
    const started = await send(
      'POST',
      '/api/uploads',
      { kind: options.kind ?? 'pitchDeck', name, size: bytes.length },
      options.token,
    );
    expect(started.status).toBe(201);
    const { uploadId, chunkBytes } = (
      (await started.json()) as { data: { uploadId: string; chunkBytes: number } }
    ).data;
    for (let offset = 0; offset < bytes.length; offset += chunkBytes) {
      const response = await handle(
        new Request(`https://bulcathon.test/api/uploads/${uploadId}?offset=${offset}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: bytes.slice(offset, offset + chunkBytes),
        }),
      );
      expect(response.status).toBe(200);
    }
    return uploadId;
  }

  it('takes a Launchpad Live pitch deck in chunks into private Drive', async () => {
    const MB = 1024 * 1024;
    // Validated before anything reaches Drive.
    expect(
      (await send('POST', '/api/uploads', { kind: 'pitchDeck', name: 'deck.exe', size: 10 }))
        .status,
    ).toBe(422);
    expect(
      (await send('POST', '/api/uploads', { kind: 'pitchDeck', name: 'deck.pdf', size: 11 * MB }))
        .status,
    ).toBe(422);
    // Contents must match the type.
    const fake = await send('POST', '/api/uploads', {
      kind: 'pitchDeck',
      name: 'deck.pdf',
      size: 1000,
    });
    const fakeId = ((await fake.json()) as { data: { uploadId: string } }).data.uploadId;
    const wrong = await handle(
      new Request(`https://bulcathon.test/api/uploads/${fakeId}?offset=0`, {
        method: 'PUT',
        body: new Uint8Array(1000).fill(7),
      }),
    );
    expect(wrong.status).toBe(422);

    const deck = pdfBytes(7 * MB);
    const uploadId = await uploadPitch('Synthetic Deck.pdf', deck);
    const body = launchpadRequest(content);
    body.pitch = {
      deck: { name: 'deck.pdf', size: 2048, type: 'application/pdf', uploadId },
      visuals: [],
    };
    const response = await submit(body);
    expect(response.status).toBe(201);
    const id = ((await response.json()) as { data: { registrationId: string } }).data
      .registrationId;
    const stored = (await db.doc(`registrations/${id}`).get()).data();
    // The server's own record of the file wins over the browser's claim.
    expect(stored?.pitch.deck).toEqual({
      name: 'Synthetic Deck.pdf',
      size: 7 * MB,
      type: 'application/pdf',
    });
    expect(stored?.pitchFileIds).toHaveLength(1);
    expect(drive.files.get(stored?.pitchFileIds[0])?.length).toBe(7 * MB);

    // An upload belongs to one registration only.
    const reuse = launchpadRequest(content, {
      email: 'other.founder@example.com',
      phone: '0300 5550000',
      transactionId: 'LP-TXN-2',
    });
    reuse.pitch = {
      deck: { name: 'deck.pdf', size: 2048, type: 'application/pdf', uploadId },
      visuals: [],
    };
    expect((await submit(reuse)).status).toBe(422);

    // Admin-only download; server-only file IDs never reach the app.
    expect((await adminGet(`/api/admin/registrations/${id}/files/0`, otherToken)).status).toBe(401);
    const download = await adminGet(`/api/admin/registrations/${id}/files/0`);
    expect(download.status).toBe(200);
    expect(download.headers.get('content-disposition')).toMatch(/^attachment/);
    const listed = await adminGet('/api/admin/registrations');
    expect(JSON.stringify(await listed.json())).not.toContain('pitchFileIds');
  });

  it('accepts pitch uploads while closed only from the organizer, and cleans them up', async () => {
    await db.doc('config/registration').set({ liveEnabled: false });
    expect(
      (await send('POST', '/api/uploads', { kind: 'pitchDeck', name: 'deck.pdf', size: 100 }))
        .status,
    ).toBe(409);
    const uploadId = await uploadPitch('deck.pdf', pdfBytes(5000), { token: adminToken });
    const body = launchpadRequest(content);
    body.pitch = {
      deck: { name: 'deck.pdf', size: 2048, type: 'application/pdf', uploadId },
      visuals: [],
    };
    expect((await submit(body, { token: adminToken })).status).toBe(201);
    expect(drive.files.size).toBe(2);
    await send('DELETE', '/api/admin/test-registrations', undefined, adminToken);
    expect(drive.files.size).toBe(0);
    expect((await db.collection('uploads').get()).size).toBe(0);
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
});

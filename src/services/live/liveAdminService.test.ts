import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { DEFAULT_QUERY } from '@/domain/admin/registrations';
import type { RegistrationRecord } from '@/domain/registration/types';
import { record } from '@/tests/registrationFactory';
import type { AdminSession } from '../contracts/auth';
import {
  AUTO_REFRESH_AFTER_MS,
  createLiveAdminService,
  mergeRecords,
  newestTimestamp,
  SYNC_OVERLAP_MS,
} from './liveAdminService';
import type { LiveAuthService } from './liveAuthService';
import type { LiveContentService } from './liveContentService';

/** A confirmed record with a DJ Night pass, as the server stores it. */
function confirmed(id: string, at: string): RegistrationRecord {
  return record({
    id,
    createdAt: at,
    isDemo: false,
    status: 'confirmed',
    socialEntitlement: 'addon',
    history: [
      { status: 'pending_verification', at, actor: 'Registrant', note: null },
      { status: 'confirmed', at, actor: 'organizer@example.com', note: null },
    ],
  });
}

function fakeAuth(role: AdminSession['role'] = 'organizer') {
  let session: AdminSession | null = { displayName: 'organizer@example.com', role, isDemo: false };
  return {
    auth: {
      getSession: () => session,
      getIdToken: async () => (session ? 'token' : null),
      subscribe: () => () => undefined,
    } as unknown as LiveAuthService,
    signOut: () => {
      session = null;
    },
  };
}

const content = {
  current: async () => eventContent,
  refresh: vi.fn(),
} as unknown as LiveContentService;

type Handler = (url: string) => unknown;

/** Stubs fetch for `/api/admin/*`; records every requested URL. */
function serve(handler: Handler) {
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      const body = handler(url);
      return body instanceof Response
        ? body
        : new Response(JSON.stringify({ ok: true, data: body }), { status: 200 });
    }),
  );
  return calls;
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('live admin service: Firestore read economy', () => {
  const first = record({ id: 'BULC-AAAAAAAA', createdAt: '2026-12-16T05:00:00.000Z' });
  const second = confirmed('BULC-BBBBBBBB', '2026-12-16T06:00:00.000Z');

  beforeEach(() => vi.useRealTimers());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('shares one load between every dashboard widget opened at the same time', async () => {
    const calls = serve(() => [first, second]);
    const { auth } = fakeAuth();
    const admin = createLiveAdminService(auth, content);
    const [summary, page, guests] = await Promise.all([
      admin.getDashboardSummary(),
      admin.listRegistrations(DEFAULT_QUERY),
      admin.getDjNightGuests(),
    ]);
    expect(summary.ok && summary.data.counts.total).toBe(2);
    expect(page.ok && page.data.total).toBe(2);
    // The super admin's guest list is built from the snapshot: no request of its own.
    expect(guests.ok && guests.data.map((g) => g.registrationId)).toEqual(['BULC-BBBBBBBB']);
    expect(calls).toEqual(['/api/admin/registrations']);
  });

  it('serves searches, filters, pages and re-renders from the snapshot without requests', async () => {
    const calls = serve(() => [first, second]);
    const admin = createLiveAdminService(fakeAuth().auth, content);
    await admin.getDashboardSummary();
    for (const search of ['B', 'BU', 'BUL', 'BULC-B', 'nobody']) {
      await admin.listRegistrations({ ...DEFAULT_QUERY, search });
    }
    await admin.listRegistrations({ ...DEFAULT_QUERY, status: 'confirmed' });
    await admin.getRegistration('BULC-AAAAAAAA');
    await admin.getDashboardSummary();
    expect(calls).toHaveLength(1);
  });

  it('refreshes with only the changes since the newest timestamp, minus the overlap', async () => {
    let changes: RegistrationRecord[] = [];
    const calls = serve((url) => (url.includes('since=') ? changes : [first, second]));
    const admin = createLiveAdminService(fakeAuth().auth, content);
    await admin.getDashboardSummary();
    const third = record({ id: 'BULC-CCCCCCCC', createdAt: '2026-12-16T07:00:00.000Z' });
    changes = [third];
    expect((await admin.refresh()).ok).toBe(true);
    const since = new Date(Date.parse('2026-12-16T06:00:00.000Z') - SYNC_OVERLAP_MS).toISOString();
    expect(calls[1]).toBe(`/api/admin/registrations?since=${encodeURIComponent(since)}`);
    const summary = await admin.getDashboardSummary();
    expect(summary.ok && summary.data.counts.total).toBe(3);
    expect(admin.getSyncState().refreshedAt).not.toBeNull();
  });

  it('never runs two refreshes at once', async () => {
    const calls = serve((url) => (url.includes('since=') ? [] : [first]));
    const admin = createLiveAdminService(fakeAuth().auth, content);
    await admin.getDashboardSummary();
    await Promise.all([admin.refresh(), admin.refresh(), admin.refresh()]);
    expect(calls).toHaveLength(2);
  });

  it('notifies screens only when a refresh actually changed something', async () => {
    serve((url) => (url.includes('since=') ? [first] : [first, second]));
    const admin = createLiveAdminService(fakeAuth().auth, content);
    await admin.getDashboardSummary();
    const listener = vi.fn();
    admin.subscribe(listener);
    // The overlap re-delivers an unchanged record: no re-render, no further reads.
    await admin.refresh();
    expect(listener).not.toHaveBeenCalled();
  });

  it('does not retry a failed load in a loop', async () => {
    const calls = serve(
      () =>
        new Response(
          JSON.stringify({ ok: false, error: { code: 'unauthorized', message: 'Sign in.' } }),
          {
            status: 401,
          },
        ),
    );
    const admin = createLiveAdminService(fakeAuth().auth, content);
    const listener = vi.fn(() => void admin.getDashboardSummary());
    admin.subscribe(listener);
    const result = await admin.getDashboardSummary();
    await flush();
    expect(result.ok).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    expect(calls).toHaveLength(1);
  });

  it('refreshes a snapshot older than a minute in the background, once', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-16T08:00:00.000Z'));
    const calls = serve((url) => (url.includes('since=') ? [] : [first]));
    const admin = createLiveAdminService(fakeAuth().auth, content);
    await admin.getDashboardSummary();
    vi.setSystemTime(Date.now() + AUTO_REFRESH_AFTER_MS + 1);
    await Promise.all([admin.getDashboardSummary(), admin.listRegistrations(DEFAULT_QUERY)]);
    await flush();
    await admin.getDashboardSummary();
    expect(calls.filter((url) => url.includes('since='))).toHaveLength(1);
  });

  it('fetches a viewer’s masked guest list from the server only after data changes', async () => {
    const calls = serve((url) =>
      url.includes('dj-night-guests') ? [] : url.includes('since=') ? [] : [first, second],
    );
    const admin = createLiveAdminService(fakeAuth('viewer').auth, content);
    await admin.getDjNightGuests();
    await admin.getDjNightGuests();
    expect(calls.filter((url) => url.includes('dj-night-guests'))).toHaveLength(1);
  });

  it('refuses viewer exports without any request', async () => {
    const calls = serve(() => [first]);
    const admin = createLiveAdminService(fakeAuth('viewer').auth, content);
    const result = await admin.exportRegistrations('all');
    expect(result.ok).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it('applies a payment decision locally instead of reloading everything', async () => {
    const decided = confirmed('BULC-AAAAAAAA', '2026-12-16T05:00:00.000Z');
    const calls = serve((url) => (url.endsWith('/verify') ? decided : [first, second]));
    const admin = createLiveAdminService(fakeAuth().auth, content);
    await admin.getDashboardSummary();
    expect((await admin.verifyPayment('BULC-AAAAAAAA', { decision: 'approve' })).ok).toBe(true);
    const summary = await admin.getDashboardSummary();
    expect(summary.ok && summary.data.counts.confirmed).toBe(2);
    expect(calls.filter((url) => url === '/api/admin/registrations')).toHaveLength(1);
  });

  it('makes no request once signed out', async () => {
    const calls = serve(() => [first]);
    const { auth, signOut } = fakeAuth();
    const admin = createLiveAdminService(auth, content);
    signOut();
    expect((await admin.getDashboardSummary()).ok).toBe(false);
    expect(calls).toHaveLength(0);
  });
});

describe('snapshot merging', () => {
  it('keeps the same array when nothing differs, so nobody is notified', () => {
    const a = record({ id: 'BULC-AAAAAAAA' });
    const current = [a];
    expect(mergeRecords(current, [structuredClone(a)])).toBe(current);
    expect(mergeRecords(current, [])).toBe(current);
  });

  it('replaces changed records and appends new ones in creation order', () => {
    const a = record({ id: 'BULC-AAAAAAAA', createdAt: '2026-12-16T05:00:00.000Z' });
    const b = record({ id: 'BULC-BBBBBBBB', createdAt: '2026-12-16T04:00:00.000Z' });
    const merged = mergeRecords([a], [{ ...a, status: 'rejected' }, b]);
    expect(merged.map((r) => [r.id, r.status])).toEqual([
      ['BULC-BBBBBBBB', 'pending_verification'],
      ['BULC-AAAAAAAA', 'rejected'],
    ]);
  });

  it('takes the newest of creation and status-change times', () => {
    const a = confirmed('BULC-AAAAAAAA', '2026-12-16T05:00:00.000Z');
    a.history = a.history.map((entry, index) =>
      index === 1 ? { ...entry, at: '2026-12-16T09:00:00.000Z' } : entry,
    );
    const b = record({ id: 'BULC-BBBBBBBB', createdAt: '2026-12-16T06:00:00.000Z' });
    expect(newestTimestamp([a, b])).toBe('2026-12-16T09:00:00.000Z');
    expect(newestTimestamp([])).toBeNull();
  });
});

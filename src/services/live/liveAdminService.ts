import { eventContent } from '@/data/eventContent';
import type { RegistrationSettingsUpdate } from '@/domain/admin/settings';
import type { CouponSummary } from '@/domain/registration/coupons';
import type { RegistrationRecord } from '@/domain/registration/types';
import type {
  AdminService,
  DjNightGuestRow,
  HealthReport,
  ViewerAccount,
} from '../contracts/admin';
import { fail, ok, type Result } from '../contracts/result';
import { createDemoStore } from '../mock/demoStore';
import { createMockAdminService } from '../mock/mockAdminService';
import { djNightGuestList } from '@/domain/registration/djTickets';
import { apiJson, apiRequest } from './api';
import type { LiveAuthService } from './liveAuthService';
import type { LiveContentService } from './liveContentService';

/**
 * A refresh asks for registrations changed since the newest server timestamp
 * already held, minus this margin, so a registration whose transaction
 * committed a little after its own timestamp is never missed. The margin
 * re-reads only the last two minutes of changes.
 */
export const SYNC_OVERLAP_MS = 2 * 60 * 1000;
/** Reads older than this refresh themselves (cheaply) on the next screen that needs them. */
export const AUTO_REFRESH_AFTER_MS = 60_000;
/** A registration missing from the snapshot triggers at most one refresh per this interval. */
const MISSING_RETRY_MS = 10_000;

export interface AdminSyncState {
  /** When the registrations were last loaded or refreshed (epoch ms). */
  refreshedAt: number | null;
  refreshing: boolean;
}

/** Newest server timestamp in the records: creation or the latest status change. */
export function newestTimestamp(records: RegistrationRecord[]): string | null {
  let newest: string | null = null;
  for (const record of records) {
    for (const at of [record.createdAt, record.history.at(-1)?.at]) {
      if (at && (newest === null || at > newest)) newest = at;
    }
  }
  return newest;
}

/**
 * Replaces records by ID and appends new ones, in creation order. Returns
 * `current` itself when nothing actually differs (the refresh margin
 * re-delivers recent records), so an unchanged refresh notifies nobody.
 */
export function mergeRecords(
  current: RegistrationRecord[],
  changes: RegistrationRecord[],
): RegistrationRecord[] {
  const byId = new Map(current.map((record) => [record.id, record]));
  let changed = false;
  for (const record of changes) {
    const existing = byId.get(record.id);
    if (existing && JSON.stringify(existing) === JSON.stringify(record)) continue;
    byId.set(record.id, record);
    changed = true;
  }
  if (!changed) return current;
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/**
 * Organizer operations in live mode. Records come from the server (which
 * checks the organizer's token on every request); summaries, search and
 * exports reuse the same domain functions as the demo over that snapshot.
 * Decisions and settings are always written through the server.
 *
 * Firestore cost control: the snapshot is loaded once per signed-in page
 * session (one read per registration) and then kept current with
 * incremental refreshes (`?since=`), which read only new or changed
 * registrations. A refresh runs when an organizer asks for one, after an
 * export is requested, or when a screen needs data older than
 * AUTO_REFRESH_AFTER_MS while the tab is visible. There is no polling,
 * concurrent loads share one request, and re-renders never fetch.
 */
export function createLiveAdminService(
  auth: LiveAuthService,
  contentService: LiveContentService,
): AdminService & {
  getPaymentScreenshot(id: string): Promise<Result<Blob>>;
  getDjNightGuests(): Promise<Result<DjNightGuestRow[]>>;
  refresh(): Promise<Result<true>>;
  getSyncState(): AdminSyncState;
  subscribeSync(listener: () => void): () => void;
} {
  const store = createDemoStore({ content: eventContent });
  const local = createMockAdminService(store);
  let loaded = false;
  let loadedFor: string | null = null;
  let refreshedAt: number | null = null;
  /** Last refresh attempt, successful or not: automatic refreshes never retry in a loop. */
  let attemptedAt = 0;
  let cursor: string | null = null;
  let inFlight: Promise<Result<true>> | null = null;
  let syncState: AdminSyncState = { refreshedAt: null, refreshing: false };
  /** Bumped whenever the registrations change; keys the viewer's guest-list cache. */
  let version = 0;
  let guestCache: { version: number; rows: DjNightGuestRow[] } | null = null;
  /** Screens reading data: notified only when the data itself changes. */
  const listeners = new Set<() => void>();
  /** The refresh bar: notified when a refresh starts or ends. */
  const syncListeners = new Set<() => void>();

  const token = async () => auth.getIdToken();
  const notify = () => listeners.forEach((listener) => listener());
  const setSync = (next: Partial<AdminSyncState>) => {
    syncState = { ...syncState, ...next };
    syncListeners.forEach((listener) => listener());
  };
  const sessionKey = () => {
    const session = auth.getSession();
    return session ? `${session.role}:${session.displayName}` : null;
  };
  const tabHidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';

  /** One load at a time: callers arriving meanwhile share it. */
  function sync(mode: 'full' | 'changes'): Promise<Result<true>> {
    inFlight ??= (async () => {
      attemptedAt = Date.now();
      setSync({ refreshing: true });
      try {
        const account = sessionKey();
        // A different account starts from a clean, full load.
        const full = mode === 'full' || !loaded || cursor === null || loadedFor !== account;
        const since = full
          ? null
          : new Date(Date.parse(cursor ?? '') - SYNC_OVERLAP_MS).toISOString();
        const result = await apiRequest<RegistrationRecord[]>(
          since
            ? `/api/admin/registrations?since=${encodeURIComponent(since)}`
            : '/api/admin/registrations',
          { token: await token() },
        );
        if (!result.ok) return result;
        const content = await contentService.current();
        const previous = store.getState().registrations;
        const registrations = full ? result.data : mergeRecords(previous, result.data);
        cursor = newestTimestamp(registrations) ?? cursor ?? new Date(0).toISOString();
        loaded = true;
        loadedFor = account;
        refreshedAt = Date.now();
        setSync({ refreshedAt });
        // Screens re-read only when something changed.
        if (!full && registrations === previous) return ok(true as const);
        version += 1;
        store.setState((state) => ({
          ...state,
          content,
          registrations,
          adminSession: {
            displayName: auth.getSession()?.displayName ?? 'Organizer',
            role: 'demo_organizer',
            isDemo: true,
          },
        }));
        return ok(true as const);
      } finally {
        inFlight = null;
        setSync({ refreshing: false });
      }
    })();
    return inFlight;
  }

  /** Loads the snapshot once; afterwards serves it, refreshing only when old and visible. */
  function ensureLoaded(): Promise<Result<true>> {
    const account = sessionKey();
    if (!account) return Promise.resolve(fail('unauthorized', 'Please sign in.'));
    if (inFlight) return inFlight;
    if (!loaded || loadedFor !== account) return sync('full');
    const stale = Date.now() - attemptedAt > AUTO_REFRESH_AFTER_MS;
    if (stale && !tabHidden()) void sync('changes');
    return Promise.resolve(ok(true as const));
  }

  const afterLoad =
    <A extends unknown[], T>(run: (...args: A) => Promise<Result<T>>) =>
    async (...args: A): Promise<Result<T>> => {
      const ready = await ensureLoaded();
      return ready.ok ? run(...args) : ready;
    };

  store.subscribe(notify);

  return {
    refresh: () => sync('changes'),
    getSyncState: () => syncState,
    subscribeSync(listener) {
      syncListeners.add(listener);
      return () => syncListeners.delete(listener);
    },
    getDashboardSummary: afterLoad(async () => {
      const summary = await local.getDashboardSummary();
      return summary.ok ? ok({ ...summary.data, simulatedEmails: 0, isDemo: false }) : summary;
    }),
    listRegistrations: afterLoad((query) => local.listRegistrations(query)),
    getRegistration: afterLoad(async (id: string) => {
      const found = await local.getRegistration(id);
      if (found.ok || Date.now() - attemptedAt < MISSING_RETRY_MS) return found;
      // Not in the snapshot (e.g. opened from a link right after it was
      // submitted): fetch what changed, then look again.
      const refreshed = await sync('changes');
      return refreshed.ok ? local.getRegistration(id) : refreshed;
    }),
    async verifyPayment(id, decision) {
      const result = await apiJson<RegistrationRecord>(
        `/api/admin/registrations/${encodeURIComponent(id)}/verify`,
        'POST',
        decision,
        await token(),
      );
      if (result.ok) {
        version += 1;
        store.setState((state) => ({
          ...state,
          registrations: state.registrations.map((r) => (r.id === id ? result.data : r)),
        }));
        contentService.refresh();
      }
      return result;
    },
    // Read-only viewers may not export (their data is masked by the server anyway).
    async exportRegistrations(scope) {
      if (auth.getSession()?.role === 'viewer') {
        return fail('forbidden', 'Read-only access: exports are not available.');
      }
      // Exports include everything up to now: fetch what changed first (cheap).
      const ready = loaded ? await sync('changes') : await sync('full');
      return ready.ok ? local.exportRegistrations(scope) : ready;
    },
    async getRegistrationSettings() {
      return apiRequest<RegistrationSettingsUpdate>('/api/admin/settings', {
        token: await token(),
      });
    },
    async updateRegistrationSettings(update) {
      const result = await apiJson<RegistrationSettingsUpdate>(
        '/api/admin/settings',
        'PUT',
        update,
        await token(),
      );
      if (result.ok) contentService.refresh();
      return result;
    },
    async listCoupons() {
      return apiRequest<CouponSummary[]>('/api/admin/coupons', { token: await token() });
    },
    // Coupon changes notify the screens, so the list shows the saved state.
    async saveCoupon(input, existingCode) {
      return notifyOnSuccess(
        await apiJson<CouponSummary>(
          '/api/admin/coupons',
          'POST',
          { input, existingCode },
          await token(),
        ),
      );
    },
    async setCouponEnabled(code, enabled) {
      return notifyOnSuccess(
        await apiJson<CouponSummary>(
          `/api/admin/coupons/${encodeURIComponent(code)}/enabled`,
          'POST',
          { enabled },
          await token(),
        ),
      );
    },
    async archiveCoupon(code) {
      return notifyOnSuccess(
        await apiJson<CouponSummary>(
          `/api/admin/coupons/${encodeURIComponent(code)}/archive`,
          'POST',
          {},
          await token(),
        ),
      );
    },
    async getDjNightGuests() {
      const ready = await ensureLoaded();
      if (!ready.ok) return ready;
      // The super admin's snapshot holds full records: the list is built
      // locally with the server's own function, at no database cost.
      if (auth.getSession()?.role !== 'viewer') {
        return ok(djNightGuestList(store.getState().registrations));
      }
      // Viewers hold masked records, so the server builds their list (it
      // de-duplicates people before masking). Fetched again only after the
      // registrations change.
      if (guestCache?.version === version) return ok(guestCache.rows);
      const requested = version;
      const result = await apiRequest<DjNightGuestRow[]>('/api/admin/dj-night-guests', {
        token: await token(),
      });
      if (result.ok) guestCache = { version: requested, rows: result.data };
      return result;
    },
    async listViewers() {
      return apiRequest<ViewerAccount[]>('/api/admin/viewers', { token: await token() });
    },
    async grantViewer(email) {
      return apiJson<ViewerAccount>('/api/admin/viewers', 'POST', { email }, await token());
    },
    async revokeViewer(uid) {
      return apiRequest<{ uid: string }>(`/api/admin/viewers/${encodeURIComponent(uid)}`, {
        method: 'DELETE',
        token: await token(),
      });
    },
    async checkHealth() {
      return apiRequest<HealthReport>('/api/admin/health', { token: await token() });
    },
    async getPaymentScreenshot(id) {
      try {
        const response = await fetch(
          `/api/admin/registrations/${encodeURIComponent(id)}/screenshot`,
          { headers: { Authorization: `Bearer ${(await token()) ?? ''}` } },
        );
        if (!response.ok) return fail('not_found', 'The payment screenshot could not be loaded.');
        return ok(await response.blob());
      } catch {
        return fail('unavailable', 'The payment screenshot could not be loaded. Try again.');
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };

  function notifyOnSuccess<T>(result: Result<T>): Result<T> {
    if (result.ok) notify();
    return result;
  }
}

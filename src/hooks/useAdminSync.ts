import { useCallback, useSyncExternalStore } from 'react';
import { useServices } from './useServices';

const NO_SYNC = { refreshedAt: null, refreshing: false } as const;
const noop = () => () => undefined;

/**
 * Live mode: when organizer data was last refreshed, and a refresh action
 * that never overlaps a running one. `null` in demo mode.
 */
export function useAdminSync(): {
  refreshedAt: number | null;
  refreshing: boolean;
  refresh: () => void;
} | null {
  const { admin } = useServices();
  const subscribe = admin.subscribeSync?.bind(admin) ?? noop;
  const snapshot = useSyncExternalStore(
    subscribe,
    () => admin.getSyncState?.() ?? NO_SYNC,
    () => NO_SYNC,
  );
  const refresh = useCallback(() => {
    if (!admin.getSyncState?.().refreshing) void admin.refresh?.();
  }, [admin]);
  return admin.refresh ? { ...snapshot, refresh } : null;
}

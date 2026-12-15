import { useEffect, useState } from 'react';
import type { Result, ServiceError } from '@/services/contracts';
import { useServices } from './useServices';

export type AdminQueryState<T> =
  | { status: 'idle'; data: null }
  | { status: 'loading'; data: T | null }
  | { status: 'ready'; data: T }
  | { status: 'error'; data: T | null; error: ServiceError };

/**
 * Runs an admin read and re-runs it whenever admin data changes (e.g. a
 * refresh or another organizer action). Pass a stable `load`. With
 * `enabled: false` nothing is loaded (for sections that load when opened).
 * Results of a superseded run are ignored.
 */
export function useAdminQuery<T>(
  load: () => Promise<Result<T>>,
  { enabled = true }: { enabled?: boolean } = {},
): AdminQueryState<T> {
  const { admin } = useServices();
  const [state, setState] = useState<AdminQueryState<T>>(
    enabled ? { status: 'loading', data: null } : { status: 'idle', data: null },
  );

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let run = 0;
    const fetchData = () => {
      const current = (run += 1);
      void load().then((result) => {
        if (!active || current !== run) return;
        setState((previous) =>
          result.ok
            ? { status: 'ready', data: result.data }
            : { status: 'error', data: previous.data, error: result.error },
        );
      });
    };
    fetchData();
    const unsubscribe = admin.subscribe(fetchData);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [admin, load, enabled]);

  // Enabled but not started yet: loading, not idle.
  return enabled && state.status === 'idle' ? { status: 'loading', data: null } : state;
}

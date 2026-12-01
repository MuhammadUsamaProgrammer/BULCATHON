import { useEffect, useState } from 'react';
import type { Result, ServiceError } from '@/services/contracts';
import { useServices } from './useServices';

export type AdminQueryState<T> =
  | { status: 'loading'; data: T | null }
  | { status: 'ready'; data: T }
  | { status: 'error'; data: T | null; error: ServiceError };

/**
 * Runs an admin read and re-runs it whenever admin data changes (e.g. a new
 * public submission or another organizer action). Pass a stable `load`.
 */
export function useAdminQuery<T>(load: () => Promise<Result<T>>): AdminQueryState<T> {
  const { admin } = useServices();
  const [state, setState] = useState<AdminQueryState<T>>({ status: 'loading', data: null });

  useEffect(() => {
    let active = true;
    const run = () =>
      void load().then((result) => {
        if (!active) return;
        setState((current) =>
          result.ok
            ? { status: 'ready', data: result.data }
            : { status: 'error', data: current.data, error: result.error },
        );
      });
    run();
    const unsubscribe = admin.subscribe(run);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [admin, load]);

  return state;
}

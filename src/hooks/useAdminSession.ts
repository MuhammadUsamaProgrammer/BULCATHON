import { useSyncExternalStore } from 'react';
import type { AdminSession } from '@/services/contracts';
import { useServices } from './useServices';

/** Current organizer session, updated when it changes. */
export function useAdminSession(): AdminSession | null {
  const { auth } = useServices();
  return useSyncExternalStore(auth.subscribe, auth.getSession, auth.getSession);
}

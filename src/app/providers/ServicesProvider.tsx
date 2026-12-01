import type { ReactNode } from 'react';
import type { Services } from '@/services/contracts';
import { ServicesContext } from './contexts';

/**
 * Injects the backend implementation. Phase 1 passes mock services; Phase 2
 * swaps in Firebase-backed services without changing consumers.
 */
export function ServicesProvider({
  services,
  children,
}: {
  services: Services;
  children: ReactNode;
}) {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

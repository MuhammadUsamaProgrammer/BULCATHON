import { useEffect, useState } from 'react';
import type { CompetitionId } from '@/domain/types';
import type { CompetitionAvailability } from '@/services/contracts';
import { useServices } from './useServices';

export type AvailabilityMap = Partial<Record<CompetitionId, CompetitionAvailability>>;

export type AvailabilityState =
  | { status: 'loading'; byId: AvailabilityMap }
  | { status: 'ready'; byId: AvailabilityMap }
  | { status: 'error'; byId: AvailabilityMap };

/**
 * Aggregate, PII-free seat availability for every competition. Refreshes when
 * the service reports a change (e.g. a submission or an organizer action).
 */
export function useAvailability(): AvailabilityState {
  const { content } = useServices();
  const [state, setState] = useState<AvailabilityState>({ status: 'loading', byId: {} });

  useEffect(() => {
    let active = true;
    const fetchAvailability = () =>
      void content.listCompetitionAvailability().then((result) => {
        if (!active) return;
        setState((current) =>
          result.ok
            ? {
                status: 'ready',
                byId: Object.fromEntries(result.data.map((entry) => [entry.competitionId, entry])),
              }
            : { status: 'error', byId: current.byId },
        );
      });
    fetchAvailability();
    const unsubscribe = content.subscribe(fetchAvailability);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [content]);

  return state;
}

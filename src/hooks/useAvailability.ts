import { useEffect, useState } from 'react';
import type { CompetitionId } from '@/domain/types';
import type { CompetitionAvailability } from '@/services/contracts';
import { useServices } from './useServices';

export type AvailabilityMap = Partial<Record<CompetitionId, CompetitionAvailability>>;

export type AvailabilityState =
  | { status: 'loading'; byId: AvailabilityMap }
  | { status: 'ready'; byId: AvailabilityMap }
  | { status: 'error'; byId: AvailabilityMap };

/** Loads aggregate, PII-free seat availability for every competition. */
export function useAvailability(): AvailabilityState {
  const { content } = useServices();
  const [state, setState] = useState<AvailabilityState>({ status: 'loading', byId: {} });

  useEffect(() => {
    let active = true;
    void content.listCompetitionAvailability().then((result) => {
      if (!active) return;
      setState(
        result.ok
          ? {
              status: 'ready',
              byId: Object.fromEntries(result.data.map((entry) => [entry.competitionId, entry])),
            }
          : { status: 'error', byId: {} },
      );
    });
    return () => {
      active = false;
    };
  }, [content]);

  return state;
}

import { useMemo } from 'react';
import { findSociety, getVisibleCompetitions } from '@/domain/content';
import {
  getCompetitionRegistrationStatus,
  type RegistrationStatus,
} from '@/domain/registrationStatus';
import type { Competition, Society } from '@/domain/types';
import type { CompetitionAvailability } from '@/services/contracts';
import { useAvailability } from './useAvailability';
import { useEventContent } from './useEventContent';

export interface CompetitionEntry {
  competition: Competition;
  society: Society | undefined;
  availability: CompetitionAvailability | undefined;
  status: RegistrationStatus;
}

/**
 * Visible competitions joined with their society, aggregate availability and
 * registration status, so every listing renders the same derived state.
 */
export function useCompetitionEntries(): CompetitionEntry[] {
  const { content } = useEventContent();
  const availability = useAvailability();

  return useMemo(
    () =>
      getVisibleCompetitions(content).map((competition) => {
        const seats = availability.byId[competition.id];
        return {
          competition,
          society: findSociety(content, competition.societyId),
          availability: seats,
          status: getCompetitionRegistrationStatus(content, competition, seats?.remaining),
        };
      }),
    [content, availability],
  );
}

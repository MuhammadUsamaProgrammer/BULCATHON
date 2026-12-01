import { computeRemaining } from '@/domain/capacity';
import { isActiveStatus } from '@/domain/registration/conflicts';
import type { CompetitionId, EventContent } from '@/domain/types';
import { validateEventContent } from '@/domain/validateContent';
import type { CompetitionAvailability, ContentService } from '../contracts/content';
import { fail, ok, type Result } from '../contracts/result';
import type { DemoState, DemoStore } from './demoStore';

export type { MockHoldCounts } from './demoStore';

/** Pending and confirmed counts: synthetic presets plus active demo records. */
export function countHolds(state: DemoState, id: CompetitionId) {
  const synthetic = state.syntheticHolds[id] ?? { pending: 0, confirmed: 0 };
  let { pending, confirmed } = synthetic;
  for (const record of state.registrations) {
    if (record.competitionId !== id || !isActiveStatus(record.status)) continue;
    if (record.status === 'confirmed') confirmed += 1;
    else pending += 1;
  }
  return { pending, confirmed };
}

export function availabilityFor(
  state: DemoState,
  id: CompetitionId,
): CompetitionAvailability | undefined {
  const competition = state.content.competitions.find((candidate) => candidate.id === id);
  if (!competition) return undefined;
  const { pending, confirmed } = countHolds(state, id);
  return {
    competitionId: id,
    cap: competition.capacity.cap,
    unit: competition.capacity.unit,
    pending,
    confirmed,
    remaining: computeRemaining(competition.capacity, pending + confirmed),
    isDemoData: true,
  };
}

/**
 * Phase 1 content service over the demo store. Hands out clones so callers
 * cannot mutate shared state, and refuses to serve invalid content.
 */
export function createMockContentService(store: DemoStore): ContentService {
  return {
    async getPublicEventContent(): Promise<Result<EventContent>> {
      const { content } = store.getState();
      const issues = validateEventContent(content);
      if (issues.length > 0) {
        if (import.meta.env.DEV) {
          console.error('Event content failed validation', issues);
        }
        return fail(
          'invalid_content',
          'Event information is temporarily unavailable. Please try again later.',
        );
      }
      return ok(structuredClone(content));
    },

    async getCompetitionAvailability(id) {
      const availability = availabilityFor(store.getState(), id);
      return availability ? ok(availability) : fail('not_found', 'Competition not found.');
    },

    async listCompetitionAvailability() {
      const state = store.getState();
      return ok(
        state.content.competitions
          .map((competition) => availabilityFor(state, competition.id))
          .filter((entry): entry is CompetitionAvailability => entry !== undefined),
      );
    },

    subscribe: (listener) => store.subscribe(listener),
  };
}

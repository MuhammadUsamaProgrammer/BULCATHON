import { eventContent as canonicalContent } from '@/data/eventContent';
import { computeRemaining } from '@/domain/capacity';
import type { CompetitionId, EventContent } from '@/domain/types';
import { validateEventContent } from '@/domain/validateContent';
import type { CompetitionAvailability, ContentService } from '../contracts/content';
import { fail, ok, type Result } from '../contracts/result';

export interface MockHoldCounts {
  pending: number;
  confirmed: number;
}

export interface MockContentServiceOptions {
  /** Content to serve; defaults to the canonical dataset. */
  content?: EventContent;
  /** Synthetic hold counts per competition. */
  holds?: Partial<Record<CompetitionId, MockHoldCounts>>;
  /** Simulated network latency in milliseconds. */
  latencyMs?: number;
}

const delay = (ms: number) =>
  ms > 0 ? new Promise<void>((resolve) => setTimeout(resolve, ms)) : Promise.resolve();

/**
 * Phase 1 content service. Serves a private copy of the canonical content and
 * hands out clones, so callers can never mutate shared state by accident.
 * No network requests are made.
 */
export function createMockContentService(options: MockContentServiceOptions = {}): ContentService {
  const content = structuredClone(options.content ?? canonicalContent);
  const holds = { ...options.holds };
  const latencyMs = options.latencyMs ?? 0;
  const issues = validateEventContent(content);

  function availabilityFor(id: CompetitionId): CompetitionAvailability | undefined {
    const competition = content.competitions.find((candidate) => candidate.id === id);
    if (!competition) return undefined;
    const { pending = 0, confirmed = 0 } = holds[id] ?? {};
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

  return {
    async getPublicEventContent(): Promise<Result<EventContent>> {
      await delay(latencyMs);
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
      await delay(latencyMs);
      const availability = availabilityFor(id);
      return availability ? ok(availability) : fail('not_found', 'Competition not found.');
    },

    async listCompetitionAvailability() {
      await delay(latencyMs);
      return ok(
        content.competitions
          .map((competition) => availabilityFor(competition.id))
          .filter((entry): entry is CompetitionAvailability => entry !== undefined),
      );
    },
  };
}

import { eventContent } from '@/data/eventContent';
import type { Competition, CompetitionId, EventContent } from '@/domain/types';
import { createMockServices } from '@/services/mock';
import type { MockHoldCounts } from '@/services/mock/mockContentService';

/** Returns a deep copy of canonical content, optionally modified for a test. */
export function contentWith(mutate?: (content: EventContent) => void): EventContent {
  const content = structuredClone(eventContent);
  mutate?.(content);
  return content;
}

export function competitionIn(content: EventContent, id: CompetitionId): Competition {
  const competition = content.competitions.find((candidate) => candidate.id === id);
  if (!competition) throw new Error(`Unknown competition ${id}`);
  return competition;
}

/** Mock services serving the given content and synthetic seat holds. */
export function servicesWith(
  content: EventContent = contentWith(),
  holds: Partial<Record<CompetitionId, MockHoldCounts>> = {},
) {
  return createMockServices({ content: { content, holds } });
}

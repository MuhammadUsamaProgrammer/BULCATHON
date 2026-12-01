import type { CapacityUnit, CompetitionId, EventContent } from '@/domain/types';
import type { Result } from './result';

/** Public, PII-free aggregate capacity for one competition. */
export interface CompetitionAvailability {
  competitionId: CompetitionId;
  cap: number | null;
  unit: CapacityUnit;
  /** Pending-verification holds. */
  pending: number;
  /** Organizer-confirmed holds. */
  confirmed: number;
  /** `max(0, cap - (pending + confirmed))`, or `null` when uncapped. */
  remaining: number | null;
  /** `true` when counts come from synthetic demo data (Phase 1). */
  isDemoData: boolean;
}

/**
 * Read access to published event content and aggregate availability.
 * Phase 1: in-memory mock. Phase 2: Firestore-backed repository.
 */
export interface ContentService {
  getPublicEventContent(): Promise<Result<EventContent>>;
  getCompetitionAvailability(id: CompetitionId): Promise<Result<CompetitionAvailability>>;
  listCompetitionAvailability(): Promise<Result<CompetitionAvailability[]>>;
  /** Notifies when published content or availability changes. Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void;
}

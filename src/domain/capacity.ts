import type { CompetitionCapacity } from './types';

/**
 * Remaining seats for a capped competition: `max(0, cap - active holds)`.
 * Active holds are pending-verification plus confirmed entries.
 * Returns `null` when the competition has no cap.
 */
export function computeRemaining(
  capacity: CompetitionCapacity,
  activeHolds: number,
): number | null {
  if (capacity.cap === null) return null;
  if (!Number.isInteger(activeHolds) || activeHolds < 0) {
    throw new RangeError(`Active holds must be a non-negative integer, received ${activeHolds}`);
  }
  return Math.max(0, capacity.cap - activeHolds);
}

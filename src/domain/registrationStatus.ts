import { parseTimestamp } from './eventDate';
import type { Competition, EventContent } from './types';

export type RegistrationBlockReason =
  'global_closed' | 'deadline_passed' | 'competition_closed' | 'sold_out';

export type RegistrationStatus =
  | { open: true; reason: null; message: null }
  | { open: false; reason: RegistrationBlockReason; message: string };

/**
 * Public wording. A full competition reads exactly like a closed one: seat
 * counts, capacities and scarcity are never shown publicly (reviewer F06).
 * The internal reason code is kept for organizers.
 */
export const REGISTRATION_BLOCK_MESSAGES: Record<RegistrationBlockReason, string> = {
  global_closed: 'Registration is currently closed.',
  deadline_passed: 'The registration deadline has passed.',
  competition_closed: 'Registration for this competition is closed.',
  sold_out: 'Registration for this competition is closed.',
};

const OPEN: RegistrationStatus = { open: true, reason: null, message: null };

function blocked(reason: RegistrationBlockReason): RegistrationStatus {
  return { open: false, reason, message: REGISTRATION_BLOCK_MESSAGES[reason] };
}

/**
 * Whether registrations are accepted at all: the global switch and deadline.
 * A missing deadline means none has been set.
 */
export function getGlobalRegistrationStatus(
  content: EventContent,
  now: Date = new Date(),
): RegistrationStatus {
  if (!content.registration.globalOpen) return blocked('global_closed');
  const deadline = parseTimestamp(content.registration.deadline);
  if (deadline && now >= deadline) return blocked('deadline_passed');
  return OPEN;
}

/**
 * Whether a specific competition accepts registrations. Checks, in order: the
 * global switch, the deadline, the competition switch and remaining seats.
 * `remaining` is `null` for uncapped competitions; `undefined` means the
 * availability is not yet known and is treated as not sold out.
 */
export function getCompetitionRegistrationStatus(
  content: EventContent,
  competition: Competition,
  remaining: number | null | undefined,
  now: Date = new Date(),
): RegistrationStatus {
  const global = getGlobalRegistrationStatus(content, now);
  if (!global.open) return global;
  if (!competition.registrationOpen) return blocked('competition_closed');
  const deadline = parseTimestamp(competition.registrationDeadline ?? null);
  if (deadline && now >= deadline) return blocked('deadline_passed');
  if (typeof remaining === 'number' && remaining <= 0) return blocked('sold_out');
  return OPEN;
}

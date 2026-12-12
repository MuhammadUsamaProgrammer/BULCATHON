import type { CompetitionId, EventContent } from '../types';
import { djTicketHolders } from './djTickets';
import type { PersonIdentity } from './identity';
import type { RegistrationRecord, RegistrationStatusValue } from './types';
import { submissionIdentities } from './validation';

/** Pending and confirmed entries hold seats and clash locks; rejected ones release them. */
export function isActiveStatus(status: RegistrationStatusValue): boolean {
  return status === 'pending_verification' || status === 'confirmed';
}

export type ConflictKind =
  'duplicate_entry' | 'clash' | 'duplicate_social_ticket' | 'social_already_held';

export interface RegistrationConflict {
  kind: ConflictKind;
  /** Who in the new submission matched, e.g. "You" or "Member 3 (Sara)". */
  person: string;
  matchedOn: 'email' | 'phone';
  existingRegistrationId: string;
  existingCompetitionId: CompetitionId | null;
}

export interface ConflictCandidate {
  mode: 'competition' | 'social_only';
  competitionId: CompetitionId | null;
  /** `true` when the registrant buys a social add-on. */
  buysSocialTicket: boolean;
  /** Team entries: which teammates (people[1…]) buy an optional ticket. */
  memberTicketBuyers?: boolean[];
  people: PersonIdentity[];
}

function clashGroupIdsFor(content: EventContent, competitionId: CompetitionId): Set<string> {
  return new Set(
    content.clashGroups
      .filter((group) => group.competitionIds.includes(competitionId))
      .map((group) => group.id),
  );
}

function match(person: PersonIdentity, others: PersonIdentity[]): 'email' | 'phone' | null {
  for (const other of others) {
    if (person.email && other.email === person.email) return 'email';
    if (person.phone && other.phone === person.phone) return 'phone';
  }
  return null;
}

/**
 * Finds conflicts between a new submission and active registrations, matching
 * by normalized email OR phone for the registrant and every team member.
 *
 * - Same competition again → `duplicate_entry`.
 * - Another competition sharing a clash group → `clash`.
 * - A second standalone social ticket → `duplicate_social_ticket`.
 * - A ticket bought for anyone (registrant or teammate) who already holds one
 *   → `social_already_held`. An included ticket is never a conflict, so
 *   holding a ticket never blocks a competition entry.
 *
 * Social-only tickets never occupy a competition clash group.
 */
export function findRegistrationConflicts(
  content: EventContent,
  existing: RegistrationRecord[],
  candidate: ConflictCandidate,
): RegistrationConflict[] {
  const conflicts: RegistrationConflict[] = [];
  const candidateGroups = candidate.competitionId
    ? clashGroupIdsFor(content, candidate.competitionId)
    : new Set<string>();

  for (const record of existing) {
    if (!isActiveStatus(record.status)) continue;
    const recordPeople = submissionIdentities(record.participant, record.team);

    for (const [index, person] of candidate.people.entries()) {
      if (
        candidate.mode === 'competition' &&
        record.mode === 'competition' &&
        record.competitionId &&
        candidate.competitionId
      ) {
        const matchedOn = match(person, recordPeople);
        const sameCompetition = record.competitionId === candidate.competitionId;
        const sharesGroup = [...clashGroupIdsFor(content, record.competitionId)].some((id) =>
          candidateGroups.has(id),
        );
        if (matchedOn && (sameCompetition || sharesGroup)) {
          conflicts.push({
            kind: sameCompetition ? 'duplicate_entry' : 'clash',
            person: person.label,
            matchedOn,
            existingRegistrationId: record.id,
            existingCompetitionId: record.competitionId,
          });
          continue;
        }
        // Competitions that do not clash: still no second paid DJ Night ticket.
      }

      // DJ Night: only someone buying a ticket can duplicate one.
      const buys =
        index === 0
          ? candidate.mode === 'social_only' || candidate.buysSocialTicket
          : candidate.memberTicketBuyers?.[index - 1] === true;
      if (!buys) continue;
      const matchedOn = match(person, djTicketHolders(record));
      if (!matchedOn) continue;
      conflicts.push({
        kind:
          candidate.mode === 'social_only' && record.socialEntitlement === 'standalone'
            ? 'duplicate_social_ticket'
            : 'social_already_held',
        person: person.label,
        matchedOn,
        existingRegistrationId: record.id,
        existingCompetitionId: record.competitionId,
      });
    }
  }
  return conflicts;
}

/** Human-readable explanation of a conflict. */
export function describeConflict(
  conflict: RegistrationConflict,
  competitionName: (id: CompetitionId | null) => string,
): string {
  const who = conflict.person === 'You' ? 'You are' : `${conflict.person} is`;
  const via = conflict.matchedOn === 'email' ? 'this email' : 'this phone number';
  switch (conflict.kind) {
    case 'duplicate_entry':
      return `${who} already registered for ${competitionName(conflict.existingCompetitionId)} with ${via}.`;
    case 'clash':
      return `${who} already registered for ${competitionName(conflict.existingCompetitionId)}, which runs at the same time.`;
    case 'duplicate_social_ticket':
      return `A DJ Night ticket has already been registered with ${via}.`;
    case 'social_already_held':
      return `A DJ Night ticket is already part of an existing registration with ${via}, so it isn’t needed again.`;
  }
}

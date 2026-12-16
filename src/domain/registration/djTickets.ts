import type { EventContent } from '../types';
import { toIdentity, type PersonIdentity } from './identity';
import type { QuoteInput, RegistrationRecord, RegistrationRequest, TeamInput } from './types';

/**
 * Individual DJ Night tickets (owner rules, 12 Dec 2026). A registration can
 * hold tickets for its registrant (included, add-on or standalone) and, in a
 * team, for each teammate: all of them when the fee includes DJ Night, or the
 * ones the leader selected (+ the add-on price each).
 */
export type DjTicketKind = 'included' | 'addon' | 'standalone';

export interface DjNightGuest {
  name: string;
  email: string;
  phone: string;
  /** As stored ('' when none was collected); viewers receive it masked. */
  cnic: string;
  role: 'registrant' | 'team member';
  ticket: DjTicketKind;
}

function includesDjNight(
  content: EventContent,
  request: Pick<RegistrationRequest, 'mode' | 'affiliation' | 'competitionId'>,
): boolean {
  if (request.mode !== 'competition') return false;
  const competition = content.competitions.find((c) => c.id === request.competitionId);
  return competition?.fee[request.affiliation].social === 'included';
}

/**
 * The teammates' DJ Night flags as the server decides them: every member when
 * the fee includes DJ Night, otherwise only explicit selections. Values sent
 * by a browser are never trusted beyond a yes/no choice.
 */
export function applyDjNightRules(
  content: EventContent,
  request: Pick<RegistrationRequest, 'mode' | 'affiliation' | 'competitionId'>,
  team: TeamInput | null,
): TeamInput | null {
  if (!team) return team;
  const included = includesDjNight(content, request);
  return {
    ...team,
    members: team.members.map((member) => ({
      ...member,
      djNight: included || member.djNight === true,
    })),
  };
}

/** Teammates buying an optional ticket (not counting included ones). */
export function memberTicketPurchases(
  content: EventContent,
  request: Pick<RegistrationRequest, 'mode' | 'affiliation' | 'competitionId' | 'team'>,
): boolean[] {
  const included = includesDjNight(content, request);
  return (request.team?.members ?? []).map((member) => !included && member.djNight === true);
}

/** The authoritative quote input for a request, counting selected teammates. */
export function quoteInputFor(content: EventContent, request: RegistrationRequest): QuoteInput {
  return {
    mode: request.mode,
    affiliation: request.affiliation,
    competitionId: request.competitionId,
    socialAddOn: request.socialAddOn,
    memberSocialAddOns: memberTicketPurchases(content, request).filter(Boolean).length,
  };
}

function registrantTicket(record: RegistrationRecord): DjTicketKind | null {
  switch (record.socialEntitlement) {
    case 'standalone':
      return 'standalone';
    case 'addon':
      return 'addon';
    case 'included':
    case 'included_coverage_unresolved':
      return 'included';
    default:
      return null;
  }
}

/** Everyone a registration admits to DJ Night, whatever its status. */
export function djNightGuests(record: RegistrationRecord): DjNightGuest[] {
  const guests: DjNightGuest[] = [];
  const own = registrantTicket(record);
  if (own) {
    guests.push({
      name: record.participant.fullName,
      email: record.participant.email,
      phone: record.participant.phone,
      cnic: record.participant.cnic ?? '',
      role: 'registrant',
      ticket: own,
    });
  }
  const memberTicket: DjTicketKind = record.quote.lines.some((l) => l.kind === 'social_included')
    ? 'included'
    : 'addon';
  for (const member of record.team?.members ?? []) {
    if (member.djNight !== true) continue;
    guests.push({
      name: member.name,
      email: member.email,
      phone: member.phone,
      cnic: member.cnic ?? '',
      role: 'team member',
      ticket: memberTicket,
    });
  }
  return guests;
}

/** Identities holding a DJ Night ticket through this registration. */
export function djTicketHolders(record: RegistrationRecord): PersonIdentity[] {
  return djNightGuests(record).map((guest) => toIdentity(guest.name, guest.email, guest.phone));
}

/**
 * The guest list: each admitted person once, from confirmed (payment-verified)
 * registrations only, matched by normalized email or phone.
 */
export function djNightGuestList(
  records: RegistrationRecord[],
): (DjNightGuest & { registrationId: string; competitionId: string | null })[] {
  const seen: PersonIdentity[] = [];
  const list: (DjNightGuest & { registrationId: string; competitionId: string | null })[] = [];
  const sorted = [...records]
    .filter((record) => record.status === 'confirmed')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const record of sorted) {
    for (const guest of djNightGuests(record)) {
      const identity = toIdentity(guest.name, guest.email, guest.phone);
      const duplicate = seen.some(
        (other) =>
          (identity.email && other.email === identity.email) ||
          (identity.phone && other.phone === identity.phone),
      );
      if (duplicate) continue;
      seen.push(identity);
      list.push({ ...guest, registrationId: record.id, competitionId: record.competitionId });
    }
  }
  return list;
}

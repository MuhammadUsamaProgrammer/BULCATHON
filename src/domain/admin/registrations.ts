import { djNightGuests } from '../registration/djTickets';
import { normalizeEmail } from '../registration/identity';
import type { RegistrationRecord, RegistrationStatusValue } from '../registration/types';
import type { CompetitionId } from '../types';

export type CompetitionFilter = CompetitionId | 'social' | 'all';
export type StatusFilter = RegistrationStatusValue | 'all';
export type RegistrationSort = 'newest' | 'oldest' | 'name' | 'amount';
/** Whether the registration includes or buys a DJ Night ticket. */
export type DjTicketFilter = 'all' | 'with' | 'without';

export interface RegistrationQuery {
  search: string;
  competition: CompetitionFilter;
  status: StatusFilter;
  djTicket: DjTicketFilter;
  sort: RegistrationSort;
  page: number;
  pageSize: number;
}

export const DEFAULT_QUERY: RegistrationQuery = {
  search: '',
  competition: 'all',
  status: 'all',
  djTicket: 'all',
  sort: 'newest',
  page: 1,
  pageSize: 10,
};

export interface RegistrationPage {
  items: RegistrationRecord[];
  total: number;
  page: number;
  pageCount: number;
}

const digits = (value: string) => value.replace(/\D/g, '');

/**
 * Matches ID, discount code, name, email or phone (ignoring formatting) of the
 * registrant and team.
 */
export function matchesRegistrationSearch(record: RegistrationRecord, search: string): boolean {
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  const needleDigits = digits(needle);
  const people = [
    {
      name: record.participant.fullName,
      email: record.participant.email,
      phone: record.participant.phone,
    },
    ...(record.team?.members ?? []).map((member) => ({
      name: member.name,
      email: member.email,
      phone: member.phone,
    })),
  ];
  if (record.id.toLowerCase().includes(needle)) return true;
  if (record.quote.discount?.code.toLowerCase() === needle) return true;
  if (record.team?.teamName.toLowerCase().includes(needle)) return true;
  return people.some(
    (person) =>
      person.name.toLowerCase().includes(needle) ||
      (normalizeEmail(person.email) ?? person.email.toLowerCase()).includes(needle) ||
      (needleDigits.length >= 4 && digits(person.phone).includes(needleDigits.replace(/^0/, ''))),
  );
}

export function matchesCompetitionFilter(
  record: RegistrationRecord,
  filter: CompetitionFilter,
): boolean {
  if (filter === 'all') return true;
  if (filter === 'social') return record.mode === 'social_only';
  return record.competitionId === filter;
}

export function matchesDjTicketFilter(record: RegistrationRecord, filter: DjTicketFilter): boolean {
  if (filter === 'all') return true;
  return djNightGuests(record).length > 0 === (filter === 'with');
}

/** Filters, sorts and paginates registrations for the admin list. */
export function queryRegistrations(
  records: RegistrationRecord[],
  query: RegistrationQuery,
): RegistrationPage {
  const filtered = records.filter(
    (record) =>
      matchesCompetitionFilter(record, query.competition) &&
      (query.status === 'all' || record.status === query.status) &&
      matchesDjTicketFilter(record, query.djTicket) &&
      matchesRegistrationSearch(record, query.search),
  );
  const sorted = [...filtered].sort((a, b) => {
    switch (query.sort) {
      case 'oldest':
        return a.createdAt.localeCompare(b.createdAt);
      case 'name':
        return a.participant.fullName.localeCompare(b.participant.fullName);
      case 'amount':
        return b.quote.total - a.quote.total || b.createdAt.localeCompare(a.createdAt);
      case 'newest':
        return b.createdAt.localeCompare(a.createdAt);
    }
  });
  const pageSize = Math.max(1, query.pageSize);
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const page = Math.min(Math.max(1, query.page), pageCount);
  return {
    items: sorted.slice((page - 1) * pageSize, page * pageSize),
    total: sorted.length,
    page,
    pageCount,
  };
}

export interface StatusCounts {
  total: number;
  pending_verification: number;
  confirmed: number;
  rejected: number;
}

export function countByStatus(records: RegistrationRecord[]): StatusCounts {
  const counts: StatusCounts = { total: 0, pending_verification: 0, confirmed: 0, rejected: 0 };
  for (const record of records) {
    counts.total += 1;
    counts[record.status] += 1;
  }
  return counts;
}

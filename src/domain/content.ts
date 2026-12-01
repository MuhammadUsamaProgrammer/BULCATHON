import { formatPKR } from './money';
import type {
  AmountPKR,
  Competition,
  CompetitionCategory,
  EventContent,
  Session,
  Society,
  SocietyId,
} from './types';
import { COMPETITION_CATEGORIES } from './types';

export const CATEGORY_LABELS: Record<CompetitionCategory, string> = {
  tech: 'Tech',
  creative: 'Creative',
  business: 'Business',
  debate: 'Debate',
  gaming: 'Gaming',
};

export const FEE_BASIS_LABELS: Record<Competition['fee']['basis'], string> = {
  per_person: 'Per person',
  per_person_per_game: 'Per person, per game',
  per_squad: 'Per squad of 4',
  per_team: 'Per team of 1–4',
  per_delegate: 'Per delegate',
};

export function getVisibleCompetitions(content: EventContent): Competition[] {
  return content.competitions.filter((competition) => competition.visible);
}

export function findCompetitionBySlug(
  content: EventContent,
  slug: string | null | undefined,
): Competition | undefined {
  if (!slug) return undefined;
  return content.competitions.find(
    (competition) => competition.slug === slug && competition.visible,
  );
}

export function findSociety(content: EventContent, id: SocietyId): Society | undefined {
  return content.societies.find((society) => society.id === id);
}

export function getOrganizer(content: EventContent): Society | undefined {
  return findSociety(content, content.event.organizerId);
}

export function getCollaborators(content: EventContent): Society[] {
  return content.societies.filter((society) => society.role === 'collaborator');
}

export function getCompetitionsBySociety(content: EventContent, id: SocietyId): Competition[] {
  return getVisibleCompetitions(content).filter((competition) => competition.societyId === id);
}

export function getVisibleSessions(content: EventContent): Session[] {
  return content.sessions.filter((session) => session.visible);
}

export function getSessionsBySociety(content: EventContent, id: SocietyId): Session[] {
  return getVisibleSessions(content).filter((session) => session.societyId === id);
}

/** Community programmes shown publicly only once confirmed and visible. */
export function getPublicCommunityPrograms(content: EventContent) {
  return content.community.filter((program) => program.confirmed && program.visible);
}

export function countCompetitionsByCategory(
  competitions: Competition[],
): Record<CompetitionCategory | 'all', number> {
  const counts = Object.fromEntries(
    COMPETITION_CATEGORIES.map((category) => [category, 0]),
  ) as Record<CompetitionCategory, number>;
  for (const competition of competitions) {
    counts[competition.category] += 1;
  }
  return { all: competitions.length, ...counts };
}

/** Cash prize pool: winner + runner-up for every competition, counted once per entry. */
export function getPrizePoolTotal(competitions: Competition[]): AmountPKR {
  return competitions.reduce(
    (total, competition) =>
      total + (competition.prizes.winner.amount ?? 0) + (competition.prizes.runnerUp.amount ?? 0),
    0,
  );
}

export interface EventStats {
  competitionCount: number;
  freeSessionCount: number;
  societyCount: number;
  prizePool: AmountPKR;
}

export function getEventStats(content: EventContent): EventStats {
  const competitions = getVisibleCompetitions(content);
  return {
    competitionCount: competitions.length,
    freeSessionCount: getVisibleSessions(content).filter((session) => session.freeEntry).length,
    societyCount: content.societies.length,
    prizePool: getPrizePoolTotal(competitions),
  };
}

/**
 * Resolves `{{token}}` placeholders in editable copy against live config so
 * prices quoted in FAQs never drift from the fee tables.
 */
export function resolveContentTokens(text: string, content: EventContent): string {
  const tokens: Record<string, string> = {
    'social.bulcAddOn': formatPKR(content.socialTicket.bulcAddOn),
    'social.standalone.bulc': formatPKR(content.socialTicket.standalone.bulc),
    'social.standalone.outsider': formatPKR(content.socialTicket.standalone.outsider),
    'payment.refundPolicy':
      content.payment.refundPolicy ??
      'The refund policy is being finalized and will be published here.',
    'event.venue': content.event.venue.name,
  };
  return text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, key: string) => tokens[key] ?? match);
}

export type CategoryFilterValue = CompetitionCategory | 'all';

/** Validates a `?category=` value; anything unknown falls back to `all`. */
export function parseCategoryFilter(value: string | null | undefined): CategoryFilterValue {
  return COMPETITION_CATEGORIES.find((category) => category === value) ?? 'all';
}

/** Case-insensitive match on name, short name, society and category. */
export function matchesCompetitionSearch(
  competition: Competition,
  society: Society | undefined,
  query: string,
): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [
    competition.name,
    competition.shortName,
    society?.name,
    society?.shortName,
    CATEGORY_LABELS[competition.category],
  ].some((value) => value?.toLowerCase().includes(needle));
}

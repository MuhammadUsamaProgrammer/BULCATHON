import { addDays, formatLegalDate } from './legal';
import { formatPKR } from './money';
import type {
  AmountPKR,
  Competition,
  CompetitionCategory,
  CompetitionGroupId,
  EventContent,
  Session,
  Society,
  SocietyId,
} from './types';
import { COMPETITION_CATEGORIES } from './types';

export const CATEGORY_LABELS: Record<CompetitionCategory, string> = {
  tech: 'Tech',
  creative: 'Creative',
  startup: 'Startup',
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

/** The official organizers, in display order. */
export function getOrganizers(content: EventContent): Society[] {
  return content.event.organizerIds
    .map((id) => findSociety(content, id))
    .filter((society): society is Society => society !== undefined);
}

/**
 * The organizers' names as one credit line, e.g. "GDGoC BULC & Debating
 * Society". `name` gives the full names for formal text.
 */
export function organizerCredit(
  content: EventContent,
  key: 'shortName' | 'name' = 'shortName',
): string {
  return getOrganizers(content)
    .map((society) => society[key])
    .join(' & ');
}

export function getCoOrganizers(content: EventContent): Society[] {
  return content.societies.filter((society) => society.role === 'co-organizer');
}

export function findCompetitionGroup(content: EventContent, id: CompetitionGroupId) {
  return content.groups.find((group) => group.id === id);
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

/** One competition's cash pool: winner + runner-up, counted once per entry (never per member). */
export function getCompetitionPrizePool(competition: Competition): AmountPKR {
  return (competition.prizes.winner.amount ?? 0) + (competition.prizes.runnerUp.amount ?? 0);
}

/** Total cash prize pool across competitions. */
export function getPrizePoolTotal(competitions: Competition[]): AmountPKR {
  return competitions.reduce(
    (total, competition) => total + getCompetitionPrizePool(competition),
    0,
  );
}

/** Cash prize pool split into winner and runner-up awards. */
export function getPrizeSplit(competitions: Competition[]): {
  winners: AmountPKR;
  runnersUp: AmountPKR;
  total: AmountPKR;
} {
  const winners = competitions.reduce((sum, c) => sum + (c.prizes.winner.amount ?? 0), 0);
  const runnersUp = competitions.reduce((sum, c) => sum + (c.prizes.runnerUp.amount ?? 0), 0);
  return { winners, runnersUp, total: winners + runnersUp };
}

export interface EventStats {
  competitionCount: number;
  divisionCount: number;
  freeSessionCount: number;
  societyCount: number;
  prizePool: AmountPKR;
}

export function getEventStats(content: EventContent): EventStats {
  const competitions = getVisibleCompetitions(content);
  return {
    competitionCount: competitions.length,
    divisionCount: new Set(competitions.map((competition) => competition.category)).size,
    freeSessionCount: getVisibleSessions(content).filter((session) => session.freeEntry).length,
    // Societies only; the host university is not counted as a society.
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
    'dj.bulcAddOn': formatPKR(content.djNight.bulcAddOn),
    'dj.standalone.bulc': formatPKR(content.djNight.standalone.bulc),
    'dj.standalone.outsider': formatPKR(content.djNight.standalone.outsider),
    'payment.refundPolicy':
      content.payment.refundPolicy ??
      'The refund policy is being finalized and will be published here.',
    'event.venue': content.event.venue.name,
    'event.organizer': organizerCredit(content, 'name') || 'the organizing societies',
    // D03: sensitive participant data is deleted within 30 days after the event.
    'retention.deleteBy': content.event.date.proposedDate
      ? formatLegalDate(addDays(content.event.date.proposedDate, 30))
      : '30 days after the event',
  };
  return text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, key: string) => tokens[key] ?? match);
}

export type CategoryFilterValue = CompetitionCategory | 'all';

/** Old category values still accepted from bookmarked URLs. */
const LEGACY_CATEGORY_ALIASES: Record<string, CompetitionCategory> = { business: 'startup' };

/** Validates a `?category=` value; legacy aliases map forward, anything unknown falls back to `all`. */
export function parseCategoryFilter(value: string | null | undefined): CategoryFilterValue {
  if (!value) return 'all';
  return (
    COMPETITION_CATEGORIES.find((category) => category === value) ??
    LEGACY_CATEGORY_ALIASES[value] ??
    'all'
  );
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

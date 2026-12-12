import { getVisibleCompetitions } from './content';
import type { AmountPKR, EventContent } from './types';

export interface DjTicketInclusion {
  id: 'outsiders' | 'included-competitions';
  label: string;
  note: string;
}

export interface DjTicketOption {
  id: 'dj-only-bulc' | 'dj-only-outsider' | 'bulc-add-on';
  /** Who the price applies to. */
  audience: string;
  kind: 'standalone' | 'add-on';
  amount: AmountPKR;
  note: string;
}

export interface DjTicketRules {
  included: DjTicketInclusion[];
  options: DjTicketOption[];
}

/**
 * Who already holds a DJ Night ticket and what a ticket costs otherwise,
 * derived from the DJ Night prices and each competition's fee configuration
 * so every page states the same rules (F04).
 */
export function getDjTicketRules(content: EventContent): DjTicketRules {
  const { djNight } = content;
  const competitions = getVisibleCompetitions(content);
  const included: DjTicketInclusion[] = [];

  if (
    competitions.length > 0 &&
    competitions.every((competition) => competition.fee.outsider.social === 'included')
  ) {
    included.push({
      id: 'outsiders',
      label: 'Outsiders',
      note: 'With every paid competition registration',
    });
  }
  const bothTiers = competitions.filter(
    (competition) =>
      competition.fee.bulc.social === 'included' && competition.fee.outsider.social === 'included',
  );
  if (bothTiers.length > 0) {
    included.push({
      id: 'included-competitions',
      label: `${bothTiers.map((competition) => competition.shortName).join(', ')} delegates`,
      note: 'In the delegate fee, BULC and outsiders',
    });
  }

  return {
    included,
    options: [
      {
        id: 'dj-only-bulc',
        audience: 'BULC students',
        kind: 'standalone',
        amount: djNight.standalone.bulc,
        note: 'DJ Night only, no competition needed',
      },
      {
        id: 'dj-only-outsider',
        audience: 'Outsiders',
        kind: 'standalone',
        amount: djNight.standalone.outsider,
        note: 'DJ Night only, no competition needed',
      },
      {
        id: 'bulc-add-on',
        audience: bothTiers.length
          ? `BULC students in competitions other than ${bothTiers.map((c) => c.shortName).join(', ')}`
          : 'BULC students in any competition',
        kind: 'add-on',
        amount: djNight.bulcAddOn,
        note: 'Optional, per person, added to your competition registration',
      },
    ],
  };
}

import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import {
  findCompetitionBySlug,
  getOrganizers,
  getPrizeSplit,
  organizerCredit,
  getVisibleCompetitions,
  parseCategoryFilter,
  resolveContentTokens,
} from './content';
import { formatPKR } from './money';

describe('formatPKR', () => {
  it('formats integer rupees with grouping and the Rs prefix', () => {
    expect(formatPKR(300)).toBe('Rs 300');
    expect(formatPKR(1000)).toBe('Rs 1,000');
    expect(formatPKR(88_000)).toBe('Rs 88,000');
    expect(formatPKR(0)).toBe('Rs 0');
    expect(formatPKR(0, { zeroAsFree: true })).toBe('Free');
  });

  it('refuses fractional amounts', () => {
    expect(() => formatPKR(10.5)).toThrow(RangeError);
  });
});

describe('findCompetitionBySlug', () => {
  it('finds visible competitions and ignores unknown or empty slugs', () => {
    expect(findCompetitionBySlug(eventContent, 'ctf')?.name).toBe('Capture the Flag');
    expect(findCompetitionBySlug(eventContent, 'nope')).toBeUndefined();
    expect(findCompetitionBySlug(eventContent, null)).toBeUndefined();
    expect(findCompetitionBySlug(eventContent, '')).toBeUndefined();
  });
});

describe('organizers', () => {
  it('lists GDGoC BULC and the Debating Society as the official organizers', () => {
    expect(getOrganizers(eventContent).map((society) => society.id)).toEqual([
      'gdgoc-bulc',
      'debates-bulc',
    ]);
    expect(organizerCredit(eventContent)).toBe('GDGoC BULC & Debating Society');
    expect(organizerCredit(eventContent, 'name')).toBe(
      'Google Developer Groups on Campus BULC & Debating Society, Bahria University',
    );
    expect(resolveContentTokens('Organized by {{event.organizer}}', eventContent)).toBe(
      'Organized by Google Developer Groups on Campus BULC & Debating Society, Bahria University',
    );
  });
});

describe('resolveContentTokens', () => {
  it('fills prices from the DJ Night config', () => {
    expect(
      resolveContentTokens(
        'Add-on {{dj.bulcAddOn}}; standalone {{dj.standalone.bulc}} / {{ dj.standalone.outsider }}',
        eventContent,
      ),
    ).toBe('Add-on Rs 500; standalone Rs 500 / Rs 1,000');
  });

  it('falls back to a TBC sentence while no refund policy is published', () => {
    const content = { ...eventContent, payment: { ...eventContent.payment, refundPolicy: null } };
    expect(resolveContentTokens('{{payment.refundPolicy}}', content)).toBe(
      'The refund policy is being finalized and will be published here.',
    );
  });

  it('leaves unknown tokens untouched so validation can flag them', () => {
    expect(resolveContentTokens('{{unknown.token}}', eventContent)).toBe('{{unknown.token}}');
  });
});

describe('parseCategoryFilter', () => {
  it('accepts the five divisions and maps the legacy business value to startup', () => {
    expect(parseCategoryFilter('startup')).toBe('startup');
    expect(parseCategoryFilter('business')).toBe('startup');
    expect(parseCategoryFilter('gaming')).toBe('gaming');
    expect(parseCategoryFilter('unknown')).toBe('all');
    expect(parseCategoryFilter(null)).toBe('all');
  });
});

describe('getPrizeSplit', () => {
  it('splits the Rs 88,000 pool into winner and runner-up awards', () => {
    expect(getPrizeSplit(getVisibleCompetitions(eventContent))).toEqual({
      winners: 55_000,
      runnersUp: 33_000,
      total: 88_000,
    });
  });
});

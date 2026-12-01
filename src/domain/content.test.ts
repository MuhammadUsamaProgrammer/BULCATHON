import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { findCompetitionBySlug, resolveContentTokens } from './content';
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
    expect(findCompetitionBySlug(eventContent, 'ctf')?.name).toBe('Capture the Flag (CTF)');
    expect(findCompetitionBySlug(eventContent, 'nope')).toBeUndefined();
    expect(findCompetitionBySlug(eventContent, null)).toBeUndefined();
    expect(findCompetitionBySlug(eventContent, '')).toBeUndefined();
  });
});

describe('resolveContentTokens', () => {
  it('fills prices from the social ticket config', () => {
    expect(
      resolveContentTokens(
        'Add-on {{social.bulcAddOn}}; standalone {{social.standalone.bulc}} / {{ social.standalone.outsider }}',
        eventContent,
      ),
    ).toBe('Add-on Rs 500; standalone Rs 500 / Rs 1,000');
  });

  it('falls back to a TBC sentence while no refund policy is published', () => {
    expect(resolveContentTokens('{{payment.refundPolicy}}', eventContent)).toBe(
      'The refund policy is being finalized and will be published here.',
    );
  });

  it('leaves unknown tokens untouched so validation can flag them', () => {
    expect(resolveContentTokens('{{unknown.token}}', eventContent)).toBe('{{unknown.token}}');
  });
});

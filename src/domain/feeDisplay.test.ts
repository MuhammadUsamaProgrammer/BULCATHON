import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { findCompetitionBySlug } from './content';
import { describeFees, describePrizes } from './feeDisplay';

const get = (slug: string) => {
  const competition = findCompetitionBySlug(eventContent, slug);
  if (!competition) throw new Error(slug);
  return competition;
};

describe('describeFees', () => {
  it('describes an individual tech competition', () => {
    expect(describeFees(get('vibe-coding'), eventContent.socialTicket)).toEqual({
      basis: 'Per person',
      lines: [
        {
          affiliation: 'bulc',
          label: 'BULC students',
          amount: 'Rs 300',
          socialNote: 'Optional social ticket +Rs 500',
          pendingPolicy: false,
        },
        {
          affiliation: 'outsider',
          label: 'Other universities',
          amount: 'Rs 1,000',
          socialNote: 'Social ticket included',
          pendingPolicy: false,
        },
      ],
    });
  });

  it('shows MUN social as included for both affiliations', () => {
    const { lines } = describeFees(get('mun'), eventContent.socialTicket);
    expect(lines.map((line) => [line.amount, line.socialNote])).toEqual([
      ['Rs 1,000', 'Social ticket included'],
      ['Rs 1,500', 'Social ticket included'],
    ]);
  });

  it('flags unresolved team social policies instead of inventing totals', () => {
    const { basis, lines } = describeFees(get('pubg-mobile'), eventContent.socialTicket);
    expect(basis).toBe('Per squad of 4');
    expect(lines.map((line) => [line.amount, line.socialNote, line.pendingPolicy])).toEqual([
      ['Rs 1,000', 'Team social ticket policy TBC', true],
      ['Rs 2,500', 'Social ticket included · member coverage TBC', true],
    ]);
  });
});

describe('describePrizes', () => {
  it('lists winner and runner-up cash prizes', () => {
    expect(describePrizes(get('ctf'))).toEqual({
      lines: [
        { label: 'Winner', value: 'Rs 5,000' },
        { label: 'Runner-up', value: 'Rs 3,000' },
      ],
      awardNote: null,
      packageTitle: null,
    });
  });

  it('uses MUN award labels and certificate mentions', () => {
    expect(describePrizes(get('mun')).lines).toEqual([
      { label: 'Best Delegate', value: 'Rs 5,000' },
      { label: 'Outstanding Delegate', value: 'Rs 3,000' },
      { label: 'Honourable Mentions', value: 'Certificates' },
    ]);
  });

  it('awards PUBG per squad and adds the RIZQ package for Launchpad Live', () => {
    expect(describePrizes(get('pubg-mobile')).awardNote).toBe('Prizes are awarded per squad.');
    const launchpad = describePrizes(get('launchpad-live'));
    expect(launchpad.lines[0]).toEqual({
      label: 'Winner',
      value: 'Rs 5,000 + RIZQ opportunity package',
    });
    expect(launchpad.awardNote).toBe('Prizes are awarded per team.');
  });
});

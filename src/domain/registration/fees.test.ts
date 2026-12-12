import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import type { Affiliation, CompetitionId } from '../types';
import { quoteRegistration, socialAddOnOffer } from './fees';
import type { QuoteInput } from './types';

function quote(input: Partial<QuoteInput> & Pick<QuoteInput, 'affiliation'>) {
  return quoteRegistration(eventContent, {
    mode: 'competition',
    competitionId: null,
    socialAddOn: false,
    ...input,
  });
}

function total(input: Partial<QuoteInput> & Pick<QuoteInput, 'affiliation'>) {
  const result = quote(input);
  if (!result.ok) throw new Error(`${result.code}: ${result.message}`);
  return result.quote.total;
}

// Acceptance test matrix — Section 12.1 of the specification.
describe('fee engine acceptance matrix', () => {
  it('BULC Vibe Coding without social: Rs 300', () => {
    expect(total({ affiliation: 'bulc', competitionId: 'vibe-coding' })).toBe(300);
  });

  it('BULC Vibe Coding with social: Rs 800 (300 + 500)', () => {
    const result = quote({ affiliation: 'bulc', competitionId: 'vibe-coding', socialAddOn: true });
    if (!result.ok) throw new Error(result.message);
    expect(result.quote.lines.map((line) => [line.kind, line.amount])).toEqual([
      ['entry', 300],
      ['social_addon', 500],
    ]);
    expect(result.quote.total).toBe(800);
    expect(result.quote.socialEntitlement).toBe('addon');
  });

  it('outsider CTF: Rs 1,000 with social included and no add-on allowed', () => {
    const result = quote({ affiliation: 'outsider', competitionId: 'ctf' });
    if (!result.ok) throw new Error(result.message);
    expect(result.quote.total).toBe(1000);
    expect(result.quote.socialEntitlement).toBe('included');
    expect(
      socialAddOnOffer(eventContent, {
        mode: 'competition',
        affiliation: 'outsider',
        competitionId: 'ctf',
      }),
    ).toBe('included');
    expect(
      quote({ affiliation: 'outsider', competitionId: 'ctf', socialAddOn: true }),
    ).toMatchObject({
      ok: false,
      code: 'social_addon_unavailable',
    });
  });

  it('BULC MUN: Rs 1,000 with social included', () => {
    const result = quote({ affiliation: 'bulc', competitionId: 'mun' });
    expect(result.ok && [result.quote.total, result.quote.socialEntitlement]).toEqual([
      1000,
      'included',
    ]);
  });

  it('outsider MUN: Rs 1,500 with social included', () => {
    const result = quote({ affiliation: 'outsider', competitionId: 'mun' });
    expect(result.ok && [result.quote.total, result.quote.socialEntitlement]).toEqual([
      1500,
      'included',
    ]);
  });

  it('BULC PUBG four-member squad, base only: Rs 1,000, not Rs 4,000', () => {
    expect(
      total({
        affiliation: 'bulc',
        competitionId: 'pubg-mobile',
      }),
    ).toBe(1000);
  });

  it('outsider PUBG four-member squad: Rs 2,500 with DJ Night included for every member', () => {
    const result = quote({
      affiliation: 'outsider',
      competitionId: 'pubg-mobile',
    });
    if (!result.ok) throw new Error(result.message);
    expect(result.quote.total).toBe(2500);
    expect(result.quote.socialEntitlement).toBe('included');
    expect(result.quote.lines.map((line) => line.label)).toContain(
      'DJ Night included for every team member',
    );
    expect(result.quote.requiresPolicyApproval).toBe(false);
    expect(result.quote.notices).toHaveLength(0);
  });

  it.each([
    ['bulc', 1000],
    ['outsider', 2500],
  ] as [Affiliation, number][])(
    'Launchpad team led by a %s student: Rs %i per team, whatever its size',
    (affiliation, amount) => {
      const result = quote({ affiliation, competitionId: 'launchpad-live' });
      expect(result.ok && [result.quote.total, result.quote.requiresPolicyApproval]).toEqual([
        amount,
        false,
      ]);
    },
  );

  it('BULC social-only: Rs 500 standalone', () => {
    const result = quote({ mode: 'social_only', affiliation: 'bulc' });
    expect(result.ok && [result.quote.total, result.quote.socialEntitlement]).toEqual([
      500,
      'standalone',
    ]);
  });

  it('outsider social-only: Rs 1,000 standalone, competition ignored', () => {
    expect(total({ mode: 'social_only', affiliation: 'outsider', competitionId: 'ctf' })).toBe(
      1000,
    );
  });

  it.each(['chess', 'tekken', 'fifa'] as CompetitionId[])(
    'BULC %s: Rs 300, Rs 800 with social',
    (id) => {
      expect(total({ affiliation: 'bulc', competitionId: id })).toBe(300);
      expect(total({ affiliation: 'bulc', competitionId: id, socialAddOn: true })).toBe(800);
    },
  );

  it.each(['chess', 'tekken', 'fifa'] as CompetitionId[])(
    'outsider %s: Rs 1,000 with social included',
    (id) => {
      expect(total({ affiliation: 'outsider', competitionId: id })).toBe(1000);
    },
  );

  it.each(['cloud-quest', 'data-hackathon', 'ctf', 'graphic-design'] as CompetitionId[])(
    'BULC %s: Rs 300, Rs 800 with social',
    (id) => {
      expect(total({ affiliation: 'bulc', competitionId: id })).toBe(300);
      expect(total({ affiliation: 'bulc', competitionId: id, socialAddOn: true })).toBe(800);
    },
  );

  it.each(['cloud-quest', 'data-hackathon', 'vibe-coding', 'graphic-design'] as CompetitionId[])(
    'outsider %s: Rs 1,000 with social included',
    (id) => {
      expect(total({ affiliation: 'outsider', competitionId: id })).toBe(1000);
    },
  );

  it.each(['launchpad-live', 'pubg-mobile', 'chess'] as CompetitionId[])(
    'BULC %s entry: optional DJ Night ticket for Rs 500, or none',
    (competitionId) => {
      expect(
        socialAddOnOffer(eventContent, { mode: 'competition', affiliation: 'bulc', competitionId }),
      ).toBe('offer');
      const base = quote({ affiliation: 'bulc', competitionId });
      const withTicket = quote({ affiliation: 'bulc', competitionId, socialAddOn: true });
      if (!base.ok || !withTicket.ok) throw new Error('quote failed');
      expect(withTicket.quote.total - base.quote.total).toBe(500);
      expect(withTicket.quote.socialEntitlement).toBe('addon');
      expect(base.quote.socialEntitlement).toBe('none');
    },
  );

  it('BULC MUN delegate: Rs 1,000 with DJ Night included and no add-on', () => {
    const result = quote({ affiliation: 'bulc', competitionId: 'mun' });
    expect(result.ok && [result.quote.total, result.quote.socialEntitlement]).toEqual([
      1000,
      'included',
    ]);
    expect(quote({ affiliation: 'bulc', competitionId: 'mun', socialAddOn: true })).toMatchObject({
      ok: false,
      code: 'social_addon_unavailable',
    });
  });

  it('every external paid entry includes DJ Night at no extra charge', () => {
    for (const competition of eventContent.competitions) {
      const result = quote({ affiliation: 'outsider', competitionId: competition.id });
      if (!result.ok) throw new Error(result.message);
      expect(result.quote.lines.find((l) => l.kind === 'social_included')?.amount).toBe(0);
      expect(
        quote({ affiliation: 'outsider', competitionId: competition.id, socialAddOn: true }),
      ).toMatchObject({ ok: false, code: 'social_addon_unavailable' });
    }
  });

  it('standalone DJ Night tickets: Rs 500 BULC, Rs 1,000 external', () => {
    expect(total({ mode: 'social_only', affiliation: 'bulc' })).toBe(500);
    expect(total({ mode: 'social_only', affiliation: 'outsider' })).toBe(1000);
  });

  it('requires a known competition in competition mode', () => {
    expect(quote({ affiliation: 'bulc' })).toMatchObject({
      ok: false,
      code: 'competition_required',
    });
    expect(
      quote({ affiliation: 'bulc', competitionId: 'robot-wars' as CompetitionId }),
    ).toMatchObject({
      ok: false,
      code: 'unknown_competition',
    });
  });

  it('stamps the config version and reads prices from config, not constants', () => {
    const content = structuredClone(eventContent);
    content.registration.configVersion = 7;
    content.djNight.bulcAddOn = 600;
    const result = quoteRegistration(content, {
      mode: 'competition',
      affiliation: 'bulc',
      competitionId: 'cloud-quest',
      socialAddOn: true,
    });
    expect(result.ok && [result.quote.total, result.quote.configVersion]).toEqual([900, 7]);
  });

  it('never produces fractional or negative totals', () => {
    for (const competition of eventContent.competitions) {
      for (const affiliation of ['bulc', 'outsider'] as Affiliation[]) {
        const result = quote({ affiliation, competitionId: competition.id });
        if (result.ok) {
          expect(Number.isInteger(result.quote.total)).toBe(true);
          expect(result.quote.total).toBeGreaterThan(0);
        }
      }
    }
  });
});

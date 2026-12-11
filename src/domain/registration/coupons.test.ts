import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { DEMO_COUPONS } from '@/data/demoCoupons';
import type { Affiliation, CompetitionId } from '../types';
import {
  applyDiscount,
  couponUses,
  discountAmount,
  evaluateCoupon,
  normalizeCouponCode,
  quoteWithCoupon,
  validateCoupon,
  type Coupon,
  type CouponContext,
} from './coupons';
import { quoteRegistration } from './fees';
import type { Quote, QuoteInput } from './types';

const NOW = new Date('2026-12-15T12:00:00+05:00');

function coupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    code: 'TEST-CODE',
    type: 'fixed',
    value: 100,
    formats: 'all',
    tiers: ['bulc', 'outsider'],
    components: 'both',
    startsAt: null,
    endsAt: null,
    maxRedemptions: null,
    enabled: true,
    archived: false,
    note: '',
    createdAt: '2026-12-11T00:00:00Z',
    updatedAt: '2026-12-11T00:00:00Z',
    ...overrides,
  };
}

function baseQuote(input: Partial<QuoteInput> & { affiliation: Affiliation }): Quote {
  const result = quoteRegistration(eventContent, {
    mode: 'competition',
    competitionId: null,
    socialAddOn: false,
    ...input,
  });
  if (!result.ok) throw new Error(result.message);
  return result.quote;
}

function context(overrides: Partial<CouponContext> = {}): CouponContext {
  return {
    mode: 'competition',
    affiliation: 'bulc',
    competitionId: 'vibe-coding',
    now: NOW,
    uses: 0,
    ...overrides,
  };
}

/** BULC Vibe Coding with the DJ Night add-on: Rs 300 + Rs 500. */
const bulcWithAddOn = () =>
  baseQuote({ affiliation: 'bulc', competitionId: 'vibe-coding', socialAddOn: true });

function discounted(quote: Quote, item: Coupon, ctx: Partial<CouponContext> = {}): Quote {
  const evaluation = evaluateCoupon(item, quote, context(ctx));
  if (!evaluation.ok) throw new Error(evaluation.message);
  return applyDiscount(quote, evaluation.discount);
}

describe('coupon totals (synthetic examples from the revision spec)', () => {
  it('Rs 100 fixed on Rs 800: Rs 700', () => {
    const quote = discounted(bulcWithAddOn(), coupon());
    expect(quote.total).toBe(700);
    expect(quote.lines.at(-1)).toEqual({
      kind: 'discount',
      label: 'Discount code TEST-CODE',
      amount: -100,
    });
    expect(quote.discount).toMatchObject({ subtotal: 800, eligibleSubtotal: 800, discount: 100 });
  });

  it('10% on Rs 1,000: Rs 900', () => {
    const base = baseQuote({ affiliation: 'outsider', competitionId: 'ctf' });
    expect(base.total).toBe(1000);
    const quote = discounted(base, coupon({ type: 'percentage', value: 10 }), {
      affiliation: 'outsider',
      competitionId: 'ctf',
    });
    expect(quote.total).toBe(900);
    expect(quote.lines.at(-1)?.label).toBe('Discount code TEST-CODE (10%)');
  });

  it('10% on the competition fee only, Rs 300 + Rs 500: Rs 770', () => {
    const quote = discounted(
      bulcWithAddOn(),
      coupon({ type: 'percentage', value: 10, components: 'competition' }),
    );
    expect(quote.discount).toMatchObject({ eligibleSubtotal: 300, discount: 30 });
    expect(quote.total).toBe(770);
  });

  it('a DJ-only component coupon discounts only the DJ ticket', () => {
    const quote = discounted(
      bulcWithAddOn(),
      coupon({ type: 'percentage', value: 50, components: 'dj' }),
    );
    expect(quote.total).toBe(550);
  });

  it('an invalid code leaves the total unchanged', () => {
    const base = bulcWithAddOn();
    const result = quoteWithCoupon(base, 'NOPE-123', [coupon()], {
      ...context(),
      registrations: [],
    });
    expect(result).toMatchObject({ ok: false, reason: 'not_found' });
    expect(base.total).toBe(800);
    expect(base.discount).toBeUndefined();
  });

  it('does not change the base quote it is applied to', () => {
    const base = bulcWithAddOn();
    const lines = [...base.lines];
    discounted(base, coupon());
    expect(base.lines).toEqual(lines);
    expect(base.total).toBe(800);
  });
});

describe('discountAmount', () => {
  it('rounds percentages once, half up, in whole rupees', () => {
    expect(discountAmount('percentage', 15, 300)).toBe(45);
    expect(discountAmount('percentage', 15, 1010)).toBe(152); // 151.5 rounds up
    expect(discountAmount('percentage', 33, 1001)).toBe(330); // 330.33 rounds down
  });

  it('never exceeds the eligible amount, so totals cannot go negative', () => {
    expect(discountAmount('fixed', 5000, 800)).toBe(800);
    expect(discountAmount('percentage', 100, 800)).toBe(800);
    const quote = discounted(bulcWithAddOn(), coupon({ value: 5000 }));
    expect(quote.total).toBe(0);
  });

  it('is zero when nothing is eligible', () => {
    expect(discountAmount('fixed', 100, 0)).toBe(0);
  });
});

describe('evaluateCoupon rejections', () => {
  const quote = bulcWithAddOn();
  const reason = (item: Coupon | undefined, ctx: Partial<CouponContext> = {}) => {
    const result = evaluateCoupon(item, quote, context(ctx));
    return result.ok ? 'ok' : result.reason;
  };

  it('rejects missing and archived codes as not found', () => {
    expect(reason(undefined)).toBe('not_found');
    expect(reason(coupon({ archived: true }))).toBe('not_found');
  });

  it('rejects disabled codes', () => {
    expect(reason(coupon({ enabled: false }))).toBe('disabled');
  });

  it('respects the start and end times (end is exclusive)', () => {
    expect(reason(coupon({ startsAt: '2026-12-16T00:00:00+05:00' }))).toBe('not_started');
    expect(reason(coupon({ startsAt: NOW.toISOString() }))).toBe('ok');
    expect(reason(coupon({ endsAt: NOW.toISOString() }))).toBe('expired');
    expect(reason(coupon({ endsAt: '2026-12-16T00:00:00+05:00' }))).toBe('ok');
  });

  it('enforces the usage limit at the boundary', () => {
    expect(reason(coupon({ maxRedemptions: 2 }), { uses: 1 })).toBe('ok');
    expect(reason(coupon({ maxRedemptions: 2 }), { uses: 2 })).toBe('exhausted');
    expect(reason(coupon({ maxRedemptions: null }), { uses: 999 })).toBe('ok');
  });

  it('limits codes to their formats, including DJ-only tickets', () => {
    const ctfOnly = coupon({ formats: ['ctf'] });
    expect(reason(ctfOnly)).toBe('wrong_format');
    expect(reason(ctfOnly, { competitionId: 'ctf' })).toBe('ok');

    const djTicket = baseQuote({ mode: 'social_only', affiliation: 'bulc' });
    const djCtx = context({ mode: 'social_only', competitionId: null });
    expect(evaluateCoupon(ctfOnly, djTicket, djCtx)).toMatchObject({ reason: 'wrong_format' });
    expect(evaluateCoupon(coupon({ formats: ['dj-only'] }), djTicket, djCtx)).toMatchObject({
      ok: true,
    });
  });

  it('limits codes to participant types', () => {
    expect(reason(coupon({ tiers: ['outsider'] }))).toBe('wrong_tier');
  });

  it('rejects a DJ coupon when the DJ ticket is included at no charge', () => {
    const included = baseQuote({ affiliation: 'outsider', competitionId: 'ctf' });
    const result = evaluateCoupon(
      coupon({ components: 'dj' }),
      included,
      context({ affiliation: 'outsider', competitionId: 'ctf' }),
    );
    expect(result).toMatchObject({ ok: false, reason: 'nothing_to_discount' });
  });
});

describe('codes and usage', () => {
  it('normalizes codes and rejects malformed ones', () => {
    expect(normalizeCouponCode('  demo-10off ')).toBe('DEMO-10OFF');
    expect(normalizeCouponCode('ab')).toBeNull();
    expect(normalizeCouponCode('-LEADING')).toBeNull();
    expect(normalizeCouponCode('HAS SPACE')).toBeNull();
    expect(normalizeCouponCode('A'.repeat(25))).toBeNull();
  });

  it('applies a lower-case code through quoteWithCoupon', () => {
    const result = quoteWithCoupon(bulcWithAddOn(), 'test-code', [coupon()], {
      ...context(),
      registrations: [],
    });
    expect(result).toMatchObject({ ok: true, quote: { total: 700 } });
  });

  it('counts pending and confirmed uses; rejected registrations release theirs', () => {
    const used = discounted(bulcWithAddOn(), coupon());
    const plain = bulcWithAddOn();
    const registrations = [
      { status: 'pending_verification', quote: used },
      { status: 'confirmed', quote: used },
      { status: 'rejected', quote: used },
      { status: 'confirmed', quote: plain },
    ];
    expect(couponUses('TEST-CODE', registrations)).toBe(2);

    const limited = [coupon({ maxRedemptions: 2 })];
    const ctx = { ...context(), registrations };
    expect(quoteWithCoupon(plain, 'TEST-CODE', limited, ctx)).toMatchObject({
      reason: 'exhausted',
    });
    const afterRejection = registrations.map((record) =>
      record.status === 'confirmed' && record.quote === used
        ? { ...record, status: 'rejected' }
        : record,
    );
    expect(
      quoteWithCoupon(plain, 'TEST-CODE', limited, { ...ctx, registrations: afterRejection }),
    ).toMatchObject({ ok: true });
  });
});

describe('validateCoupon (admin form)', () => {
  const known: (CompetitionId | 'dj-only')[] = ['ctf', 'vibe-coding', 'dj-only'];

  it('accepts a well-formed coupon', () => {
    expect(validateCoupon(coupon(), [], known)).toEqual({});
  });

  it('reports each invalid field', () => {
    const errors = validateCoupon(
      coupon({
        code: 'x',
        value: 0,
        formats: [],
        tiers: [],
        startsAt: '2026-12-20T00:00:00Z',
        endsAt: '2026-12-19T00:00:00Z',
        maxRedemptions: 0,
        note: 'n'.repeat(201),
      }),
      [],
      known,
    );
    expect(Object.keys(errors).sort()).toEqual(
      ['code', 'endsAt', 'formats', 'maxRedemptions', 'note', 'tiers', 'value'].sort(),
    );
  });

  it('rejects duplicate codes, percentages above 100 and unknown formats', () => {
    expect(validateCoupon(coupon(), [coupon()], known).code).toMatch(/already uses/);
    expect(validateCoupon(coupon({ type: 'percentage', value: 101 }), [], known).value).toMatch(
      /at most 100/,
    );
    expect(validateCoupon(coupon({ value: 12.5 }), [], known).value).toMatch(/whole number/);
    expect(validateCoupon(coupon({ formats: ['mun'] }), [], known).formats).toMatch(
      /no longer exist/,
    );
  });
});

describe('synthetic demo coupons', () => {
  it('are clearly marked as demo codes and valid', () => {
    const formats: (CompetitionId | 'dj-only')[] = [
      ...eventContent.competitions.map((competition) => competition.id),
      'dj-only',
    ];
    for (const item of DEMO_COUPONS) {
      expect(item.code.startsWith('DEMO-')).toBe(true);
      const others = DEMO_COUPONS.filter((other) => other !== item);
      expect(validateCoupon(item, others, formats)).toEqual({});
    }
  });
});

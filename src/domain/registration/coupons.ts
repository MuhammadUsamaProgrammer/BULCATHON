import type { Affiliation, AmountPKR, CompetitionId } from '../types';
import { AFFILIATION_LABELS } from '../feeDisplay';
import { formatPKR } from '../money';
import type { Quote, QuoteLine, RegistrationMode } from './types';

/**
 * Discount coupons (reviewer F11). Policy is a proposal until the organizers
 * approve it (open question V4): one code per registration, no stacking, no
 * active codes by default, and no checkout when the payable amount is zero.
 *
 * Applying a code only previews it. A trusted server validates again at
 * submission; usage is derived from registrations (pending and confirmed hold
 * a use, rejected releases it), so a code is never double-counted.
 */

export type CouponType = 'fixed' | 'percentage';

/** Which part of the fee a coupon discounts. Included DJ tickets are worth 0. */
export type CouponComponents = 'competition' | 'dj' | 'both';

/** Formats a coupon applies to: competitions by id, or a DJ Night ticket only. */
export type CouponFormat = CompetitionId | 'dj-only';

export interface Coupon {
  /** Normalized: upper case letters, digits and hyphens. */
  code: string;
  type: CouponType;
  /** Whole PKR for `fixed`; a whole percentage 1–99 for `percentage` (D14). */
  value: number;
  /** `all`, or an explicit list of eligible formats. */
  formats: 'all' | CouponFormat[];
  tiers: Affiliation[];
  components: CouponComponents;
  /** ISO-8601 with offset, or `null` for no limit. */
  startsAt: string | null;
  endsAt: string | null;
  /** `null` = unlimited. Pending and confirmed registrations count. */
  maxRedemptions: number | null;
  enabled: boolean;
  /** Archived codes stay for history and cannot be applied. */
  archived: boolean;
  /** Internal note for organizers; never shown publicly. */
  note: string;
  createdAt: string;
  updatedAt: string;
  /** Who changed the coupon and when, oldest first. */
  history: CouponChange[];
}

export type CouponAction = 'created' | 'edited' | 'enabled' | 'disabled' | 'archived';

export interface CouponChange {
  action: CouponAction;
  at: string;
  actor: string;
}

/** The coupon terms recorded on a registration's fee snapshot. */
export interface AppliedDiscount {
  code: string;
  type: CouponType;
  value: number;
  components: CouponComponents;
  /** The part of the subtotal the coupon applied to. */
  eligibleSubtotal: AmountPKR;
  subtotal: AmountPKR;
  discount: AmountPKR;
}

export type CouponRejection =
  | 'invalid_format'
  | 'not_found'
  | 'disabled'
  | 'not_started'
  | 'expired'
  | 'exhausted'
  | 'wrong_format'
  | 'wrong_tier'
  | 'nothing_to_discount'
  /** D14: a code may never reduce a paid registration to zero. */
  | 'would_be_free';

export type CouponEvaluation =
  { ok: true; discount: AppliedDiscount } | { ok: false; reason: CouponRejection; message: string };

const CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,23}$/;

/** Trims and upper-cases a code; `null` when it cannot be a valid code. */
export function normalizeCouponCode(raw: string): string | null {
  const code = raw.trim().toUpperCase();
  return CODE_PATTERN.test(code) ? code : null;
}

const MESSAGES: Record<CouponRejection, string> = {
  invalid_format: 'Enter a code of 3–24 letters, numbers or hyphens.',
  not_found: 'This discount code isn’t valid.',
  disabled: 'This discount code is no longer active.',
  not_started: 'This discount code isn’t active yet.',
  expired: 'This discount code has expired.',
  exhausted: 'This discount code has reached its usage limit.',
  wrong_format: 'This discount code doesn’t apply to your selection.',
  wrong_tier: 'This discount code doesn’t apply to your participant type.',
  nothing_to_discount: 'This discount code doesn’t apply to anything you are paying for.',
  would_be_free: 'This discount code can’t reduce your total to zero, so it can’t be used here.',
};

const reject = (reason: CouponRejection): CouponEvaluation => ({
  ok: false,
  reason,
  message: MESSAGES[reason],
});

/** Lines a coupon component covers. Included tickets have no value to discount. */
function eligibleAmount(lines: QuoteLine[], components: CouponComponents): AmountPKR {
  return lines.reduce((sum, line) => {
    const competition = line.kind === 'entry';
    const dj = line.kind === 'social_addon' || line.kind === 'social_standalone';
    if (competition && components !== 'dj') return sum + line.amount;
    if (dj && components !== 'competition') return sum + line.amount;
    return sum;
  }, 0);
}

/**
 * Discount in whole PKR, rounded once (half up) with integer arithmetic and
 * never more than the eligible amount.
 */
export function discountAmount(type: CouponType, value: number, eligible: AmountPKR): AmountPKR {
  const raw = type === 'fixed' ? value : Math.floor((eligible * value + 50) / 100);
  return Math.max(0, Math.min(raw, eligible));
}

export interface CouponContext {
  mode: RegistrationMode;
  affiliation: Affiliation;
  competitionId: CompetitionId | null;
  now: Date;
  /** Active (pending or confirmed) registrations already using the code. */
  uses: number;
}

/**
 * Checks a coupon against a quote without consuming it. Order: existence,
 * status, dates, usage limit, scope, then amount.
 */
export function evaluateCoupon(
  coupon: Coupon | undefined,
  quote: Quote,
  context: CouponContext,
): CouponEvaluation {
  if (!coupon || coupon.archived) return reject('not_found');
  if (!coupon.enabled) return reject('disabled');
  const time = context.now.getTime();
  if (coupon.startsAt && time < Date.parse(coupon.startsAt)) return reject('not_started');
  if (coupon.endsAt && time >= Date.parse(coupon.endsAt)) return reject('expired');
  if (coupon.maxRedemptions !== null && context.uses >= coupon.maxRedemptions) {
    return reject('exhausted');
  }
  const format: CouponFormat | null =
    context.mode === 'social_only' ? 'dj-only' : context.competitionId;
  if (coupon.formats !== 'all' && (!format || !coupon.formats.includes(format))) {
    return reject('wrong_format');
  }
  if (!coupon.tiers.includes(context.affiliation)) return reject('wrong_tier');

  const subtotal = quote.lines.reduce((sum, line) => sum + line.amount, 0);
  const eligibleSubtotal = eligibleAmount(quote.lines, coupon.components);
  const discount = discountAmount(coupon.type, coupon.value, eligibleSubtotal);
  if (discount <= 0) return reject('nothing_to_discount');
  if (subtotal > 0 && discount >= subtotal) return reject('would_be_free');

  return {
    ok: true,
    discount: {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      components: coupon.components,
      eligibleSubtotal,
      subtotal,
      discount,
    },
  };
}

/** Adds a discount line and reduces the total; the total never goes below 0. */
export function applyDiscount(quote: Quote, discount: AppliedDiscount): Quote {
  const label =
    discount.type === 'percentage'
      ? `Discount code ${discount.code} (${discount.value}%)`
      : `Discount code ${discount.code}`;
  return {
    ...quote,
    lines: [...quote.lines, { kind: 'discount', label, amount: -discount.discount }],
    total: Math.max(0, discount.subtotal - discount.discount),
    discount,
  };
}

/** Message shown when a discount would leave nothing to pay. */
export const ZERO_PAYABLE_MESSAGE =
  'This discount leaves nothing to pay. Registrations without a payment can’t be submitted until the organizers approve how they are reviewed.';

export function describeDiscount(discount: AppliedDiscount): string {
  return `${discount.code}: −${formatPKR(discount.discount)}`;
}

/** Active uses of a code: pending and confirmed registrations hold one each. */
export function couponUses(
  code: string,
  registrations: { status: string; quote: Quote }[],
): number {
  return registrations.filter(
    (record) => record.status !== 'rejected' && record.quote.discount?.code === code,
  ).length;
}

/** Field errors for creating or editing a coupon, keyed by field. */
export function validateCoupon(
  coupon: Coupon,
  others: Coupon[],
  knownFormats: CouponFormat[],
): Record<string, string> {
  const errors: Record<string, string> = {};
  const code = normalizeCouponCode(coupon.code);
  if (!code) errors.code = MESSAGES.invalid_format;
  else if (others.some((other) => other.code === code)) {
    errors.code = 'Another coupon already uses this code.';
  }
  if (!Number.isInteger(coupon.value) || coupon.value <= 0) {
    errors.value = 'Enter a whole number above 0.';
  } else if (coupon.type === 'percentage' && coupon.value > 99) {
    errors.value = 'A percentage can be at most 99; 100% codes are not allowed.';
  } else if (coupon.type === 'fixed' && coupon.value > 100_000) {
    errors.value = 'A fixed discount can be at most Rs 100,000.';
  }
  if (coupon.formats !== 'all') {
    if (coupon.formats.length === 0) errors.formats = 'Choose at least one format.';
    else if (coupon.formats.some((format) => !knownFormats.includes(format))) {
      errors.formats = 'Some selected formats no longer exist.';
    }
  }
  if (coupon.tiers.length === 0) errors.tiers = 'Choose at least one participant type.';
  const start = coupon.startsAt ? Date.parse(coupon.startsAt) : null;
  const end = coupon.endsAt ? Date.parse(coupon.endsAt) : null;
  if (start !== null && Number.isNaN(start)) errors.startsAt = 'Enter a valid start time.';
  if (end !== null && Number.isNaN(end)) errors.endsAt = 'Enter a valid end time.';
  if (start !== null && end !== null && !Number.isNaN(start) && end <= start) {
    errors.endsAt = 'The end must be after the start.';
  }
  if (
    coupon.maxRedemptions !== null &&
    (!Number.isInteger(coupon.maxRedemptions) || coupon.maxRedemptions < 1)
  ) {
    errors.maxRedemptions = 'Enter a whole number of 1 or more, or leave it empty.';
  }
  if (coupon.note.length > 200) errors.note = 'Keep the note to 200 characters.';
  return errors;
}

export type CouponQuoteResult =
  { ok: true; quote: Quote } | { ok: false; reason: CouponRejection; message: string };

/**
 * Prices a base quote with a code, as the preview and the submission both do.
 * Usage counts come from the given registrations.
 */
export function quoteWithCoupon(
  base: Quote,
  rawCode: string,
  coupons: Coupon[],
  context: Omit<CouponContext, 'uses'> & { registrations: { status: string; quote: Quote }[] },
): CouponQuoteResult {
  const code = normalizeCouponCode(rawCode);
  if (!code) return { ok: false, reason: 'invalid_format', message: MESSAGES.invalid_format };
  const coupon = coupons.find((candidate) => candidate.code === code);
  const evaluation = evaluateCoupon(coupon, base, {
    ...context,
    uses: couponUses(code, context.registrations),
  });
  return evaluation.ok ? { ok: true, quote: applyDiscount(base, evaluation.discount) } : evaluation;
}

// ---------------------------------------------------------------------------
// Organizer views

/** What organizers see for a coupon right now. Archived and disabled win. */
export type CouponStatus =
  'active' | 'scheduled' | 'expired' | 'exhausted' | 'disabled' | 'archived';

export const COUPON_STATUS_LABELS: Record<CouponStatus, string> = {
  active: 'Active',
  scheduled: 'Scheduled',
  expired: 'Expired',
  exhausted: 'Limit reached',
  disabled: 'Disabled',
  archived: 'Archived',
};

export function couponStatus(coupon: Coupon, now: Date, uses: number): CouponStatus {
  if (coupon.archived) return 'archived';
  if (!coupon.enabled) return 'disabled';
  const time = now.getTime();
  if (coupon.endsAt && time >= Date.parse(coupon.endsAt)) return 'expired';
  if (coupon.startsAt && time < Date.parse(coupon.startsAt)) return 'scheduled';
  if (coupon.maxRedemptions !== null && uses >= coupon.maxRedemptions) return 'exhausted';
  return 'active';
}

export interface CouponSummary {
  coupon: Coupon;
  /** Pending and confirmed registrations using the code. */
  uses: number;
  confirmedUses: number;
  /** Total discount given on those registrations, in PKR. */
  discountGiven: AmountPKR;
  status: CouponStatus;
}

export function summarizeCoupon(
  coupon: Coupon,
  registrations: { status: string; quote: Quote }[],
  now: Date,
): CouponSummary {
  const active = registrations.filter(
    (record) => record.status !== 'rejected' && record.quote.discount?.code === coupon.code,
  );
  const uses = active.length;
  return {
    coupon,
    uses,
    confirmedUses: active.filter((record) => record.status === 'confirmed').length,
    discountGiven: active.reduce((sum, record) => sum + (record.quote.discount?.discount ?? 0), 0),
    status: couponStatus(coupon, now, uses),
  };
}

export type CouponStatusFilter = CouponStatus | 'all' | 'current';

/** Search by code or note; `current` hides archived codes. Newest first. */
export function filterCoupons(
  summaries: CouponSummary[],
  query: { search: string; status: CouponStatusFilter },
): CouponSummary[] {
  const needle = query.search.trim().toLowerCase();
  return summaries
    .filter(({ coupon, status }) => {
      if (query.status === 'current' && status === 'archived') return false;
      if (query.status !== 'all' && query.status !== 'current' && status !== query.status) {
        return false;
      }
      if (!needle) return true;
      return (
        coupon.code.toLowerCase().includes(needle) || coupon.note.toLowerCase().includes(needle)
      );
    })
    .sort((a, b) => b.coupon.createdAt.localeCompare(a.coupon.createdAt));
}

const COMPONENT_LABELS: Record<CouponComponents, string> = {
  both: 'the competition fee and DJ Night ticket',
  competition: 'the competition fee',
  dj: 'the DJ Night ticket',
};

export function describeCouponValue(coupon: Pick<Coupon, 'type' | 'value'>): string {
  return coupon.type === 'percentage' ? `${coupon.value}%` : formatPKR(coupon.value);
}

/**
 * One sentence an organizer can check before saving, e.g. "10% off the
 * competition fee for BULC students on CTF or Chess; up to 20 uses."
 */
export function describeCoupon(
  coupon: Pick<Coupon, 'type' | 'value' | 'components' | 'formats' | 'tiers' | 'maxRedemptions'>,
  formatName: (format: CouponFormat) => string,
): string {
  const tiers =
    coupon.tiers.length === 2
      ? 'everyone'
      : coupon.tiers.map((tier) => AFFILIATION_LABELS[tier]).join(', ') || 'no one';
  const formats =
    coupon.formats === 'all'
      ? 'any format'
      : coupon.formats.map(formatName).join(' or ') || 'no format';
  const limit =
    coupon.maxRedemptions === null
      ? 'no usage limit'
      : `up to ${coupon.maxRedemptions} ${coupon.maxRedemptions === 1 ? 'use' : 'uses'}`;
  return `${describeCouponValue(coupon)} off ${COMPONENT_LABELS[coupon.components]} for ${tiers} on ${formats}; ${limit}.`;
}

/** The editable part of a coupon. */
export type CouponInput = Omit<Coupon, 'createdAt' | 'updatedAt' | 'archived' | 'history'>;

export function emptyCouponInput(): CouponInput {
  return {
    code: '',
    type: 'fixed',
    value: 0,
    formats: 'all',
    tiers: ['bulc', 'outsider'],
    components: 'both',
    startsAt: null,
    endsAt: null,
    maxRedemptions: null,
    enabled: true,
    note: '',
  };
}

import { FEE_BASIS_LABELS } from '../content';
import { AFFILIATION_LABELS } from '../feeDisplay';
import { formatPKR } from '../money';
import type { EventContent } from '../types';
import type { Quote, QuoteInput, QuoteLine, SocialEntitlement } from './types';

export type QuoteErrorCode =
  'competition_required' | 'unknown_competition' | 'social_addon_unavailable';

export type QuoteResult =
  { ok: true; quote: Quote } | { ok: false; code: QuoteErrorCode; message: string };

const fail = (code: QuoteErrorCode, message: string): QuoteResult => ({ ok: false, code, message });

/**
 * Calculates the amount due for one registration from canonical config.
 *
 * One submission is exactly one paid competition (with its included or
 * optional social ticket) or one standalone social ticket. Team fees are flat
 * per team and set by the team leader's tier alone (owner decision, 12 Dec
 * 2026): teammates inherit it, and the fee is never multiplied by team size.
 * DJ Night (owner rules, 12 Dec 2026): included for students of other
 * universities with every paid competition and for MUN delegates; BULC
 * students elsewhere may buy one for the add-on price, per person. In a
 * team, an included ticket admits every registered member; optional tickets
 * are bought for the members the leader selects.
 */
export function quoteRegistration(content: EventContent, input: QuoteInput): QuoteResult {
  const configVersion = content.registration.configVersion;

  if (input.mode === 'social_only') {
    const amount = content.djNight.standalone[input.affiliation];
    return {
      ok: true,
      quote: {
        lines: [
          {
            kind: 'social_standalone',
            label: `DJ Night ticket only (${AFFILIATION_LABELS[input.affiliation]})`,
            amount,
          },
        ],
        total: amount,
        currency: 'PKR',
        configVersion,
        feeBasis: 'Per person',
        socialEntitlement: 'standalone',
        notices: [],
        requiresPolicyApproval: false,
      },
    };
  }

  if (!input.competitionId) {
    return fail('competition_required', 'Choose a competition to see the fee.');
  }
  const competition = content.competitions.find((c) => c.id === input.competitionId);
  if (!competition) {
    return fail('unknown_competition', 'This competition is not available.');
  }

  const fee = competition.fee[input.affiliation];

  const lines: QuoteLine[] = [
    {
      kind: 'entry',
      label: `${competition.name} — ${AFFILIATION_LABELS[input.affiliation]}`,
      amount: fee.amount,
    },
  ];
  const notices: string[] = [];
  let socialEntitlement: SocialEntitlement = 'none';

  if (fee.social === 'included') {
    if (input.socialAddOn) {
      return fail('social_addon_unavailable', 'A DJ Night ticket is already included in this fee.');
    }
    lines.push({
      kind: 'social_included',
      label:
        fee.socialCoverage === 'every_member'
          ? 'DJ Night included for every team member'
          : 'DJ Night ticket included',
      amount: 0,
    });
    socialEntitlement = 'included';
  } else {
    const members =
      fee.socialCoverage === 'every_member'
        ? Math.max(0, Math.min(20, Math.floor(input.memberSocialAddOns ?? 0)))
        : 0;
    const tickets = (input.socialAddOn ? 1 : 0) + members;
    if (tickets > 0) {
      lines.push({
        kind: 'social_addon',
        label:
          tickets === 1
            ? 'DJ Night ticket add-on'
            : `DJ Night tickets (${tickets} × ${formatPKR(content.djNight.bulcAddOn)})`,
        amount: tickets * content.djNight.bulcAddOn,
      });
    }
    if (input.socialAddOn) socialEntitlement = 'addon';
  }

  return {
    ok: true,
    quote: {
      lines,
      total: lines.reduce((sum, line) => sum + line.amount, 0),
      currency: 'PKR',
      configVersion,
      feeBasis: FEE_BASIS_LABELS[competition.fee.basis],
      socialEntitlement,
      notices,
      requiresPolicyApproval: false,
    },
  };
}

/** Whether the optional social add-on checkbox should be offered. */
export function socialAddOnOffer(
  content: EventContent,
  input: Pick<QuoteInput, 'mode' | 'affiliation' | 'competitionId'>,
): 'offer' | 'included' | 'not_applicable' {
  if (input.mode === 'social_only' || !input.competitionId) return 'not_applicable';
  const competition = content.competitions.find((c) => c.id === input.competitionId);
  if (!competition) return 'not_applicable';
  const fee = competition.fee[input.affiliation];
  return fee.social === 'included' ? 'included' : 'offer';
}

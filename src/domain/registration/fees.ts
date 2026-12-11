import { FEE_BASIS_LABELS } from '../content';
import { AFFILIATION_LABELS } from '../feeDisplay';
import { formatPKR } from '../money';
import type { EventContent } from '../types';
import type { Quote, QuoteInput, QuoteLine, SocialEntitlement } from './types';

export type QuoteErrorCode =
  | 'competition_required'
  | 'unknown_competition'
  | 'social_addon_unavailable'
  | 'team_social_policy_unresolved'
  | 'mixed_team_policy_unresolved';

export type QuoteResult =
  { ok: true; quote: Quote } | { ok: false; code: QuoteErrorCode; message: string };

const fail = (code: QuoteErrorCode, message: string): QuoteResult => ({ ok: false, code, message });

/** Shown when live registration refuses an option whose DJ Night coverage is unresolved (V5). */
export const COVERAGE_BLOCKED_MESSAGE =
  'Registration for this option is not open yet: the organizers have not confirmed whether the included DJ Night ticket covers every team member.';

const COVERAGE_NOTICE =
  'Whether the included DJ Night ticket covers every team member has not been confirmed by the organizers yet.';

/**
 * Calculates the amount due for one registration from canonical config.
 *
 * One submission is exactly one paid competition (with its included or
 * optional social ticket) or one standalone social ticket. Team fees are flat
 * per team. Cases the brief leaves open — mixed-affiliation teams and team
 * social add-ons — return an error instead of an invented total.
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
  const isTeam = competition.entry.kind === 'team';

  if (isTeam && input.memberAffiliations?.some((member) => member !== input.affiliation)) {
    const { bulc, outsider } = competition.fee;
    return fail(
      'mixed_team_policy_unresolved',
      `Pricing for teams that mix BULC students and students from other universities has not been confirmed. Base rates are ${formatPKR(bulc.amount)} for BULC teams and ${formatPKR(outsider.amount)} for teams from other universities.`,
    );
  }

  const lines: QuoteLine[] = [
    {
      kind: 'entry',
      label: `${competition.name} — ${AFFILIATION_LABELS[input.affiliation]}`,
      amount: fee.amount,
    },
  ];
  const notices: string[] = [];
  let socialEntitlement: SocialEntitlement = 'none';
  let requiresPolicyApproval = false;

  if (fee.social === 'included') {
    if (input.socialAddOn) {
      return fail('social_addon_unavailable', 'A DJ Night ticket is already included in this fee.');
    }
    lines.push({ kind: 'social_included', label: 'DJ Night ticket included', amount: 0 });
    if (fee.socialCoverage === 'unresolved_team') {
      socialEntitlement = 'included_coverage_unresolved';
      notices.push(COVERAGE_NOTICE);
      requiresPolicyApproval = true;
    } else {
      socialEntitlement = 'included';
    }
  } else if (input.socialAddOn) {
    if (fee.socialCoverage === 'unresolved_team') {
      return fail(
        'team_social_policy_unresolved',
        'DJ Night tickets for teams are not available yet: the organizers have not confirmed whether one ticket covers the captain or every member.',
      );
    }
    lines.push({
      kind: 'social_addon',
      label: 'DJ Night ticket add-on',
      amount: content.djNight.bulcAddOn,
    });
    socialEntitlement = 'addon';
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
      requiresPolicyApproval,
    },
  };
}

/** Whether the optional social add-on checkbox should be offered. */
export function socialAddOnOffer(
  content: EventContent,
  input: Pick<QuoteInput, 'mode' | 'affiliation' | 'competitionId'>,
): 'offer' | 'included' | 'unresolved' | 'not_applicable' {
  if (input.mode === 'social_only' || !input.competitionId) return 'not_applicable';
  const competition = content.competitions.find((c) => c.id === input.competitionId);
  if (!competition) return 'not_applicable';
  const fee = competition.fee[input.affiliation];
  if (fee.social === 'included') return 'included';
  return fee.socialCoverage === 'unresolved_team' ? 'unresolved' : 'offer';
}

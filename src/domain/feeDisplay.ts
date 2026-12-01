import { FEE_BASIS_LABELS } from './content';
import { formatPKR } from './money';
import type { Affiliation, AffiliationFee, Competition, SocialTicketPricing } from './types';

export const AFFILIATION_LABELS: Record<Affiliation, string> = {
  bulc: 'BULC students',
  outsider: 'Other universities',
};

export interface FeeLine {
  affiliation: Affiliation;
  label: string;
  amount: string;
  /** Social ticket note, e.g. "Social ticket included". */
  socialNote: string;
  /** `true` when the note reflects a policy organizers still need to confirm. */
  pendingPolicy: boolean;
}

export interface FeeDescription {
  basis: string;
  lines: FeeLine[];
}

function socialNote(
  fee: AffiliationFee,
  social: SocialTicketPricing,
): { text: string; pending: boolean } {
  if (fee.social === 'included') {
    return fee.socialCoverage === 'registrant'
      ? { text: 'Social ticket included', pending: false }
      : { text: 'Social ticket included · member coverage TBC', pending: true };
  }
  return fee.socialCoverage === 'registrant'
    ? { text: `Optional social ticket +${formatPKR(social.bulcAddOn)}`, pending: false }
    : { text: 'Team social ticket policy TBC', pending: true };
}

/** Public fee lines for a competition, derived from canonical config. */
export function describeFees(
  competition: Competition,
  social: SocialTicketPricing,
): FeeDescription {
  return {
    basis: FEE_BASIS_LABELS[competition.fee.basis],
    lines: (['bulc', 'outsider'] as const).map((affiliation) => {
      const fee = competition.fee[affiliation];
      const note = socialNote(fee, social);
      return {
        affiliation,
        label: AFFILIATION_LABELS[affiliation],
        amount: formatPKR(fee.amount),
        socialNote: note.text,
        pendingPolicy: note.pending,
      };
    }),
  };
}

export interface PrizeLine {
  label: string;
  value: string;
}

export interface PrizeDescription {
  lines: PrizeLine[];
  /** e.g. "Prizes are awarded per squad." */
  awardNote: string | null;
  packageTitle: string | null;
}

/** Public prize lines; team prizes are per team, never multiplied by members. */
export function describePrizes(competition: Competition): PrizeDescription {
  const { winner, runnerUp, additional, awardedPer, opportunityPackage } = competition.prizes;
  const cash = (amount: number | null, note?: string) =>
    amount === null ? (note ?? 'Award') : formatPKR(amount);

  const lines: PrizeLine[] = [
    {
      label: winner.label,
      value: `${cash(winner.amount)}${opportunityPackage ? ` + ${opportunityPackage.title}` : ''}`,
    },
    { label: runnerUp.label, value: cash(runnerUp.amount) },
    ...additional.map((award) => ({ label: award.label, value: cash(award.amount, award.note) })),
  ];

  return {
    lines,
    awardNote:
      awardedPer === 'squad'
        ? 'Prizes are awarded per squad.'
        : awardedPer === 'team'
          ? 'Prizes are awarded per team.'
          : null,
    packageTitle: opportunityPackage?.title ?? null,
  };
}

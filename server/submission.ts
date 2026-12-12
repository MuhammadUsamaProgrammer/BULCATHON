import { describeConflict, findRegistrationConflicts } from '@/domain/registration/conflicts';
import { COVERAGE_BLOCKED_MESSAGE, quoteRegistration } from '@/domain/registration/fees';
import { validateRegistrationRequest } from '@/domain/registration/request';
import type { Quote, RegistrationRecord, RegistrationRequest } from '@/domain/registration/types';
import { normalizeTransactionId, submissionIdentities } from '@/domain/registration/validation';
import { type Coupon, quoteWithCoupon, ZERO_PAYABLE_MESSAGE } from '@/domain/registration/coupons';
import {
  getCompetitionRegistrationStatus,
  getGlobalRegistrationStatus,
} from '@/domain/registrationStatus';
import { computeRemaining } from '@/domain/capacity';
import type { CompetitionId, EventContent } from '@/domain/types';
import { httpError } from './http';

/** Lookup keys for duplicate and clash checks: normalized emails and phones. */
export function identityKeys(request: Pick<RegistrationRequest, 'participant' | 'team'>): string[] {
  const keys = new Set<string>();
  for (const person of submissionIdentities(request.participant, request.team)) {
    if (person.email) keys.add(`e:${person.email}`);
    if (person.phone) keys.add(`p:${person.phone}`);
  }
  return [...keys];
}

export function transactionKey(transactionId: string): string {
  return `t:${normalizeTransactionId(transactionId)}`;
}

export interface SubmissionState {
  content: EventContent;
  /** Active and inactive registrations sharing an email or phone with the request. */
  related: RegistrationRecord[];
  /** Active holds in the requested competition, when it has a cap. */
  activeHolds: number;
  /** Whether the transaction ID was already used by another registration. */
  transactionUsed: boolean;
  /** The requested discount code (if it exists) and the registrations using it. */
  coupons?: Coupon[];
  couponRegistrations?: { status: string; quote: Quote }[];
  now: Date;
}

/**
 * Every check a live submission must pass, with authoritative prices. Pure:
 * the caller loads the state (inside a Firestore transaction for the final
 * check) and throws the returned error. Returns the quote to store.
 */
export function evaluateSubmission(request: RegistrationRequest, state: SubmissionState): Quote {
  const { content, now } = state;
  const competitionName = (id: CompetitionId | null) =>
    content.competitions.find((c) => c.id === id)?.name ?? 'a competition';

  if (!content.registration.liveRegistrationEnabled) {
    throw httpError('closed', 'Registration has not opened yet.');
  }

  // Priced first: options with unresolved pricing or coverage are refused outright.
  const quoted = quoteRegistration(content, {
    mode: request.mode,
    affiliation: request.affiliation,
    competitionId: request.competitionId,
    socialAddOn: request.socialAddOn,
    memberAffiliations: request.team?.members.map((member) => member.affiliation),
  });
  if (!quoted.ok) throw httpError('policy_unresolved', quoted.message);
  if (quoted.quote.requiresPolicyApproval) {
    throw httpError('policy_unresolved', COVERAGE_BLOCKED_MESSAGE);
  }
  let quote = quoted.quote;

  const validation = validateRegistrationRequest(content, request);
  if (validation.problems.length || Object.keys(validation.fieldErrors).length) {
    throw httpError('validation', 'Some details need attention before you can submit.', {
      details: validation.problems,
      fieldErrors: validation.fieldErrors,
    });
  }

  if (request.mode === 'competition') {
    const competition = content.competitions.find((c) => c.id === request.competitionId);
    if (!competition) throw httpError('validation', 'Choose a competition.');
    const remaining = computeRemaining(competition.capacity, state.activeHolds);
    const status = getCompetitionRegistrationStatus(content, competition, remaining, now);
    if (!status.open) {
      throw httpError(status.reason === 'sold_out' ? 'sold_out' : 'closed', status.message);
    }
  } else {
    const status = getGlobalRegistrationStatus(content, now);
    if (!status.open) throw httpError('closed', status.message);
  }

  if (request.couponCode) {
    // Re-validated with authoritative prices and usage; the browser's discount is ignored.
    const priced = quoteWithCoupon(quote, request.couponCode, state.coupons ?? [], {
      mode: request.mode,
      affiliation: request.affiliation,
      competitionId: request.competitionId,
      now,
      registrations: state.couponRegistrations ?? [],
    });
    if (!priced.ok) {
      throw httpError('coupon_invalid', `${priced.message} It has been removed from your total.`);
    }
    quote = priced.quote;
  }

  if (quote.total === 0 && !content.registration.allowZeroPayable) {
    throw httpError('policy_unresolved', ZERO_PAYABLE_MESSAGE);
  }
  if (
    quote.total !== request.acknowledgedQuote.total ||
    quote.configVersion !== request.acknowledgedQuote.configVersion
  ) {
    throw httpError(
      'quote_changed',
      'The fee changed while you were registering. Please review the updated amount.',
    );
  }

  if (state.transactionUsed) {
    throw httpError(
      'duplicate',
      'This transaction ID has already been used for another registration. Each payment can be used for one registration only.',
      {
        fieldErrors: {
          'payment.sender.transactionId': 'This transaction ID has already been used.',
        },
      },
    );
  }

  const conflicts = findRegistrationConflicts(content, state.related, {
    mode: request.mode,
    competitionId: request.competitionId,
    buysSocialTicket: request.socialAddOn,
    people: submissionIdentities(request.participant, request.team),
  });
  if (conflicts.length) {
    throw httpError('duplicate', 'This registration conflicts with an existing one.', {
      details: [
        ...new Set(conflicts.map((conflict) => describeConflict(conflict, competitionName))),
      ],
    });
  }
  return quote;
}

const ID_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Non-sequential, hard-to-guess registration reference. */
export function newRegistrationId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `BULC-${Array.from(bytes, (byte) => ID_ALPHABET[byte % ID_ALPHABET.length]).join('')}`;
}

/** The record to store; Drive file IDs are kept outside it. */
export function buildRecord(
  id: string,
  request: RegistrationRequest,
  quote: Quote,
  at: string,
): RegistrationRecord {
  return {
    id,
    createdAt: at,
    mode: request.mode,
    affiliation: request.affiliation,
    competitionId: request.competitionId,
    participant: request.participant,
    studentIdFile: null,
    team: request.team,
    pitch: request.pitch,
    extras: request.extras,
    socialEntitlement: quote.socialEntitlement,
    quote,
    payment: { ...request.payment, transactionId: null },
    status: 'pending_verification',
    history: [{ status: 'pending_verification', at, actor: 'Registrant', note: null }],
    isDemo: false,
  };
}

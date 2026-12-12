import type {
  ParticipantDetails,
  Quote,
  QuoteInput,
  RegistrationMode,
  RegistrationRequest,
  RegistrationStatusValue,
  TeamInput,
} from '@/domain/registration/types';
import type { AmountPKR, CompetitionId } from '@/domain/types';
import type { Result } from './result';

export interface ConflictCheckInput {
  mode: RegistrationMode;
  competitionId: CompetitionId | null;
  participant: Pick<ParticipantDetails, 'email' | 'phone'>;
  team: Pick<TeamInput, 'members'> | null;
  socialAddOn: boolean;
  /** Teammates buying an optional DJ Night ticket, in member order. */
  memberTicketBuyers?: boolean[];
}

export interface SubmissionReceipt {
  registrationId: string;
  competitionId: CompetitionId | null;
  /** Competition name or "DJ Night ticket only". */
  itemLabel: string;
  amount: AmountPKR;
  status: RegistrationStatusValue;
  /** Address the confirmation email is (or, in Phase 1, would be) sent to. */
  emailTo: string;
  emailDelivery: 'simulated' | 'queued' | 'manual';
  isDemo: boolean;
}

/**
 * Public registration operations.
 * Phase 1: in-memory mock. Phase 2: trusted server functions.
 */
export interface RegistrationService {
  /** Calculates the fee from current published configuration. */
  quoteRegistration(input: QuoteInput): Promise<Result<Quote>>;
  /**
   * Previews a discount code against the current quote. Never consumes the
   * code; the submission validates it again.
   */
  previewCoupon(input: QuoteInput & { couponCode: string }): Promise<Result<Quote>>;
  /** Early clash/duplicate feedback; the submission re-checks everything. */
  checkConflicts(input: ConflictCheckInput): Promise<Result<string[]>>;
  /**
   * Validates, re-quotes, checks open state, capacity and conflicts, then
   * creates exactly one Pending verification registration. Retrying with the
   * same idempotency key and payload returns the original result.
   */
  submitRegistration(
    request: RegistrationRequest,
    idempotencyKey: string,
    /** The selected files; the live service uploads the payment screenshot. */
    files?: { screenshot: File | null },
  ): Promise<Result<SubmissionReceipt>>;
}

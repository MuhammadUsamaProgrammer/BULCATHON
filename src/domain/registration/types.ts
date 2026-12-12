import type { Affiliation, AmountPKR, CompetitionId } from '../types';
import type { AppliedDiscount } from './coupons';

/**
 * Registration intent: a competition entry or a DJ Night ticket on its own.
 * The stored value `social_only` is kept so saved records stay readable; it is
 * shown as "DJ Night ticket only" everywhere. The participant fee tier
 * (`Affiliation`: BULC or outsider) is a separate choice.
 */
export type RegistrationMode = 'competition' | 'social_only';
export type RegistrationIntent = RegistrationMode;

export type RegistrationStatusValue = 'pending_verification' | 'confirmed' | 'rejected';

export const REGISTRATION_STATUS_LABELS: Record<RegistrationStatusValue, string> = {
  pending_verification: 'Pending verification',
  confirmed: 'Confirmed',
  rejected: 'Rejected',
};

/** Metadata of a selected file. File contents never leave the browser in Phase 1. */
export interface FileMeta {
  name: string;
  size: number;
  type: string;
  /**
   * Live mode, Launchpad files only: the finished chunked upload holding the
   * file. Sent with the request; the server stores its own metadata instead.
   */
  uploadId?: string;
}

export interface ParticipantDetails {
  fullName: string;
  email: string;
  phone: string;
  university: string;
  department: string;
  semester: string;
  /** BULC students only. */
  enrollmentNumber: string;
  /**
   * Outsiders only (replaces the student ID card): 13 digits once normalized.
   * A format check only, not identity verification.
   */
  cnic: string;
}

export interface TeamMemberInput {
  name: string;
  email: string;
  phone: string;
  university: string;
  affiliation: Affiliation;
  /** PUBG Mobile only, optional. */
  inGameId: string;
  /** Members from other universities only: 13 digits once normalized. */
  cnic: string;
}

export interface TeamInput {
  teamName: string;
  /** Members other than the captain; the captain is the registrant. */
  members: TeamMemberInput[];
  /** PUBG Mobile only. */
  captainInGameId: string;
  /** Launchpad Live only. */
  startupName: string;
  startupDescription: string;
  /** Launchpad Live only, optional: an http(s) link to a prototype or demo. */
  prototypeLink: string;
}

/** Launchpad Live uploads. Phase 1 keeps file metadata only. */
export interface PitchFiles {
  deck: FileMeta;
  /** Optional product visuals. */
  visuals: FileMeta[];
}

/**
 * Payment details (decision D10, 12 Dec 2026, replacing the F12 sender
 * account fields): sender name and transaction ID (the amount field was
 * removed on 12 Dec 2026; the amount due is the server's quote). No bank
 * account number, passwords, PINs, OTPs or card numbers are collected.
 */
export interface SenderAccountDetails {
  senderName: string;
  transactionId: string;
  /**
   * Legacy only: records from before 13 Dec 2026 carry the amount the
   * participant typed. New registrations store only the server-calculated
   * amount due (`quote.total`); the amount received is verified by an admin.
   */
  paidAmount?: string;
}

export interface IndividualExtras {
  gamingHandle: string;
  munExperience: string;
  munPortfolioPreference: string;
}

/**
 * Who the social ticket covers for a quote.
 * `included_coverage_unresolved`: included for the team, but whether it covers
 * every member is not yet decided by organizers.
 */
export type SocialEntitlement =
  'none' | 'included' | 'included_coverage_unresolved' | 'addon' | 'standalone';

export type QuoteLineKind =
  'entry' | 'social_addon' | 'social_included' | 'social_standalone' | 'discount';

export interface QuoteLine {
  kind: QuoteLineKind;
  label: string;
  amount: AmountPKR;
}

export interface Quote {
  lines: QuoteLine[];
  total: AmountPKR;
  currency: 'PKR';
  configVersion: number;
  feeBasis: string | null;
  socialEntitlement: SocialEntitlement;
  /** Policy notices that must be shown with the quote. */
  notices: string[];
  /**
   * `true` when the quote depends on a policy organizers have not approved.
   * Allowed in the Phase 1 demo; blocks live checkout.
   */
  requiresPolicyApproval: boolean;
  /** Applied discount code, if any (absent on quotes made before coupons). */
  discount?: AppliedDiscount | null;
}

export interface QuoteInput {
  mode: RegistrationMode;
  affiliation: Affiliation;
  competitionId: CompetitionId | null;
  socialAddOn: boolean;
  /** Affiliations of team members other than the captain. */
  memberAffiliations?: Affiliation[];
  /** Optional discount code to preview or apply. */
  couponCode?: string | null;
}

/** The cleaned request a registration service receives. */
export interface RegistrationRequest {
  mode: RegistrationMode;
  affiliation: Affiliation;
  competitionId: CompetitionId | null;
  participant: ParticipantDetails;
  team: TeamInput | null;
  /** Launchpad Live only. */
  pitch: PitchFiles | null;
  extras: Partial<IndividualExtras>;
  socialAddOn: boolean;
  payment: { sender: SenderAccountDetails; screenshot: FileMeta };
  /** The discount code applied at the fee summary, if any. */
  couponCode: string | null;
  /** The total and config version the registrant reviewed. */
  acknowledgedQuote: { total: AmountPKR; configVersion: number };
}

export interface StatusHistoryEntry {
  status: RegistrationStatusValue;
  at: string;
  actor: string;
  note: string | null;
}

export type EmailEventType =
  'registration_received' | 'registration_confirmed' | 'registration_rejected';

export interface EmailEvent {
  id: string;
  type: EmailEventType;
  registrationId: string;
  to: string;
  at: string;
  /** Phase 1 never sends email; events are simulated. */
  delivery: 'simulated';
}

export interface RegistrationRecord {
  id: string;
  createdAt: string;
  mode: RegistrationMode;
  affiliation: Affiliation;
  competitionId: CompetitionId | null;
  participant: ParticipantDetails;
  /** Legacy records only: outsiders now give a CNIC instead of a student ID card. */
  studentIdFile: FileMeta | null;
  team: TeamInput | null;
  pitch: PitchFiles | null;
  extras: Partial<IndividualExtras>;
  socialEntitlement: SocialEntitlement;
  /** Immutable fee snapshot taken at submission. */
  quote: Quote;
  payment: {
    /** `null` only on legacy records, which carry a transaction ID instead. */
    sender: SenderAccountDetails | null;
    /** Legacy records only. */
    transactionId: string | null;
    screenshot: FileMeta;
  };
  status: RegistrationStatusValue;
  history: StatusHistoryEntry[];
  /** `true` for demo records; `false` for real registrations. */
  isDemo: boolean;
  /** Live only: submitted by the organizer to test the system; deletable from the dashboard. */
  isTest?: boolean;
}

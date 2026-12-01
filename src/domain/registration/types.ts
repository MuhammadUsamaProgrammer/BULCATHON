import type { Affiliation, AmountPKR, CompetitionId } from '../types';

export type RegistrationMode = 'competition' | 'social_only';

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
}

export interface TeamMemberInput {
  name: string;
  email: string;
  phone: string;
  university: string;
  affiliation: Affiliation;
  /** PUBG Mobile only. */
  inGameId: string;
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

export type QuoteLineKind = 'entry' | 'social_addon' | 'social_included' | 'social_standalone';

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
}

export interface QuoteInput {
  mode: RegistrationMode;
  affiliation: Affiliation;
  competitionId: CompetitionId | null;
  socialAddOn: boolean;
  /** Affiliations of team members other than the captain. */
  memberAffiliations?: Affiliation[];
}

/** The cleaned request a registration service receives. */
export interface RegistrationRequest {
  mode: RegistrationMode;
  affiliation: Affiliation;
  competitionId: CompetitionId | null;
  participant: ParticipantDetails;
  studentIdFile: FileMeta | null;
  team: TeamInput | null;
  extras: Partial<IndividualExtras>;
  socialAddOn: boolean;
  payment: { transactionId: string; screenshot: FileMeta };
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
  studentIdFile: FileMeta | null;
  team: TeamInput | null;
  extras: Partial<IndividualExtras>;
  socialEntitlement: SocialEntitlement;
  /** Immutable fee snapshot taken at submission. */
  quote: Quote;
  payment: { transactionId: string; screenshot: FileMeta };
  status: RegistrationStatusValue;
  history: StatusHistoryEntry[];
  /** `true` for every Phase 1 record. */
  isDemo: true;
}

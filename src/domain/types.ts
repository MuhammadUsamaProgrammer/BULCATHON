/**
 * Canonical event content types.
 *
 * Every event fact rendered by the site is described by these types and lives in
 * one dataset (`src/data/eventContent.ts`). Unknown facts are `null` or carry an
 * explicit `confirmed: false` flag so the UI can show "to be announced" states
 * instead of invented values.
 */

/** Integer amount in Pakistani rupees. */
export type AmountPKR = number;

export const COMPETITION_CATEGORIES = ['tech', 'creative', 'business', 'debate', 'gaming'] as const;
export type CompetitionCategory = (typeof COMPETITION_CATEGORIES)[number];

export const AFFILIATIONS = ['bulc', 'outsider'] as const;
export type Affiliation = (typeof AFFILIATIONS)[number];

export type SocietyId = 'gdgoc-bulc' | 'debates-bulc' | 'rizq-bulc' | 'owasp-bulc' | 'canva-bulc';

export type CompetitionId =
  | 'cloud-quest'
  | 'data-hackathon'
  | 'vibe-coding'
  | 'ctf'
  | 'graphic-design'
  | 'launchpad-live'
  | 'mun'
  | 'chess'
  | 'tekken'
  | 'fifa'
  | 'pubg-mobile';

export type SessionId = 'professors-panel' | 'tedtalk';

/** Icon keys map to the shared icon set in the UI layer. */
export type IconKey =
  | 'cloud'
  | 'database'
  | 'sparkles'
  | 'shield'
  | 'palette'
  | 'rocket'
  | 'landmark'
  | 'crown'
  | 'swords'
  | 'trophy'
  | 'crosshair'
  | 'graduation-cap'
  | 'mic'
  | 'heart-handshake';

// ---------------------------------------------------------------------------
// Entry format
// ---------------------------------------------------------------------------

export interface IndividualEntry {
  kind: 'individual';
  /** Public label, e.g. "Individual" or "Individual delegate". */
  label: string;
}

export interface TeamEntry {
  kind: 'team';
  /** Public label, e.g. "Team of 1–4" or "Squad of exactly 4". */
  label: string;
  /** The captain counts as one member. */
  minMembers: number;
  maxMembers: number;
  /** Word used for the group in UI copy ("team", "squad"). */
  unitNoun: string;
}

export type EntryFormat = IndividualEntry | TeamEntry;

// ---------------------------------------------------------------------------
// Fees and prizes
// ---------------------------------------------------------------------------

export type FeeBasis =
  'per_person' | 'per_person_per_game' | 'per_squad' | 'per_team' | 'per_delegate';

/**
 * How the social ticket relates to a paid entry for one affiliation.
 * - `included`: the entry fee already includes a social ticket.
 * - `optional_addon`: an optional social ticket may be bought with the entry.
 */
export type SocialTicketPolicy = 'included' | 'optional_addon';

/**
 * Who the social policy covers.
 * - `registrant`: the single registrant (individual formats).
 * - `unresolved_team`: the brief does not say whether the ticket covers the
 *   captain or every member; no team social total may be presented until
 *   organizers approve a policy.
 */
export type SocialCoverage = 'registrant' | 'unresolved_team';

export interface AffiliationFee {
  amount: AmountPKR;
  social: SocialTicketPolicy;
  socialCoverage: SocialCoverage;
}

export interface CompetitionFee {
  basis: FeeBasis;
  bulc: AffiliationFee;
  outsider: AffiliationFee;
}

export interface PrizeAward {
  /** Award title, e.g. "Winner" or "Best Delegate". */
  label: string;
  /** Cash amount, or `null` for a non-cash award (certificates). */
  amount: AmountPKR | null;
  /** Extra non-cash note, e.g. "certificates". */
  note?: string;
}

export interface CompetitionPrizes {
  /** First-place cash award (counted toward the prize pool). */
  winner: PrizeAward;
  /** Second-place cash award (counted toward the prize pool). */
  runnerUp: PrizeAward;
  /** Additional non-pool awards, e.g. Honourable Mentions. */
  additional: PrizeAward[];
  /** Prizes awarded once per team/squad, never multiplied by members. */
  awardedPer: 'participant' | 'team' | 'squad';
  /** Non-cash opportunity package attached to the winning entry. */
  opportunityPackage: OpportunityPackage | null;
}

export interface OpportunityPackage {
  title: string;
  providedBy: SocietyId;
  items: string[];
  /** Caveats that must be shown with the package. */
  disclaimer: string;
}

// ---------------------------------------------------------------------------
// Content sections
// ---------------------------------------------------------------------------

export interface ContentBlock {
  /** Optional sub-heading, e.g. "Round 1 — Practical". */
  heading?: string;
  paragraphs?: string[];
  bullets?: string[];
  /** Ordered steps rendered as a flow. */
  steps?: string[];
  /** Weighted criteria, e.g. judging percentages. */
  weights?: { label: string; percent: number }[];
}

/** A section is either supplied content or `null` ("Details coming soon"). */
export type ContentSection = ContentBlock[] | null;

export interface CompetitionSections {
  overview: ContentSection;
  format: ContentSection;
  judging: ContentSection;
  rules: ContentSection;
  whatToBring: ContentSection;
}

// ---------------------------------------------------------------------------
// Registration-specific configuration per competition
// ---------------------------------------------------------------------------

export type CapacityUnit = 'participants' | 'teams';

export interface CompetitionCapacity {
  /** Maximum active (pending + confirmed) entries; `null` = no cap. */
  cap: number | null;
  unit: CapacityUnit;
}

/** Optional/required extra fields collected in wizard step 3. */
export type ExtraFieldKey =
  | 'gamingHandle'
  | 'munExperience'
  | 'munPortfolioPreference'
  | 'teamName'
  | 'startupName'
  | 'startupDescription'
  | 'inGameId';

export interface ExtraFieldConfig {
  key: ExtraFieldKey;
  label: string;
  required: boolean;
  /** Shown when the requirement still needs organizer confirmation. */
  pendingConfirmation: boolean;
  helpText?: string;
}

export interface Competition {
  id: CompetitionId;
  /** URL slug; equal to the id for every competition. */
  slug: CompetitionId;
  name: string;
  /** Compact name for chips, tables and narrow layouts. */
  shortName: string;
  tagline: string | null;
  /** One-sentence summary for cards. */
  summary: string;
  category: CompetitionCategory;
  societyId: SocietyId;
  /** Credit line when it differs from "Organized by", e.g. "Powered by". */
  societyCredit: 'organized' | 'powered';
  /** Optional grouping for a shared overview, e.g. Gaming Arena. */
  groupId: 'gaming-arena' | null;
  icon: IconKey;
  entry: EntryFormat;
  /** Human-readable duration, `null` when not supplied. */
  duration: string | null;
  fee: CompetitionFee;
  prizes: CompetitionPrizes;
  capacity: CompetitionCapacity;
  sections: CompetitionSections;
  /** Extra registration fields collected for this competition. */
  extraFields: ExtraFieldConfig[];
  /** Per-competition registration switch. */
  registrationOpen: boolean;
  visible: boolean;
}

// ---------------------------------------------------------------------------
// Societies, sessions and community programmes
// ---------------------------------------------------------------------------

export type SocialPlatform = 'instagram' | 'linkedin' | 'facebook' | 'website' | 'x' | 'youtube';

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
}

export interface Society {
  id: SocietyId;
  name: string;
  shortName: string;
  role: 'organizer' | 'collaborator';
  /** One-line description; `null` until supplied by the society. */
  description: string | null;
  /** Path to an approved logo asset; `null` renders a neutral placeholder. */
  logo: string | null;
  /** Approved social links only; empty until supplied. */
  links: SocialLink[];
  /** Short public credit for what the society runs, e.g. "Powers Graphic Designing". */
  activitySummary: string;
}

export interface Speaker {
  id: string;
  name: string;
  title: string;
  organization: string;
  /** Approved photo path; `null` renders an initials avatar. */
  photo: string | null;
}

export interface Session {
  id: SessionId;
  slug: SessionId;
  title: string;
  societyId: SocietyId;
  summary: string;
  description: string[];
  icon: IconKey;
  freeEntry: true;
  /** Free sessions are informational unless organizers add a sign-up process. */
  registrationRequired: false;
  speakers: Speaker[];
  speakersConfirmed: boolean;
  visible: boolean;
}

export interface CommunityProgram {
  id: 'rizq-little-stars';
  title: string;
  societyId: SocietyId;
  summary: string;
  activities: string[];
  /** Hidden from public pages until organizers confirm it. */
  confirmed: boolean;
  visible: boolean;
  /** Never publicly registrable. */
  publicRegistration: false;
}

// ---------------------------------------------------------------------------
// Event-level configuration
// ---------------------------------------------------------------------------

export interface EventDate {
  /** Proposed calendar date (YYYY-MM-DD) shown only once confirmed. */
  proposedDate: string | null;
  confirmed: boolean;
  /** ISO-8601 start timestamp with offset; required for a countdown. */
  startsAt: string | null;
  /** ISO-8601 end timestamp with offset, when known. */
  endsAt: string | null;
  timeZone: 'Asia/Karachi';
  /** Text shown while the date is unconfirmed. */
  unconfirmedLabel: string;
}

export interface ContactDetails {
  email: string | null;
  whatsapp: string | null;
  instagram: SocialLink | null;
}

export interface SocialTicketPricing {
  /** Standalone social ticket price by affiliation. */
  standalone: Record<Affiliation, AmountPKR>;
  /** Optional add-on price for BULC individual entries. */
  bulcAddOn: AmountPKR;
  description: string;
  /** What the ticket includes; `null` until organizers describe it. */
  inclusions: string[] | null;
}

export interface ClashGroup {
  id: string;
  label: string;
  description: string;
  competitionIds: CompetitionId[];
  /** `false` until the run-of-show is confirmed. */
  confirmed: boolean;
}

export interface RegistrationSettings {
  /** Global switch for accepting registrations. */
  globalOpen: boolean;
  /** ISO-8601 deadline with offset; `null` = not set. */
  deadline: string | null;
  /**
   * Whether real (non-demo) registrations and payments may be accepted.
   * Stays `false` until payment details and required policies are approved.
   */
  liveRegistrationEnabled: boolean;
  /** Bumped whenever fees or registration rules change. */
  configVersion: number;
}

export type PaymentMethodKind = 'bank' | 'jazzcash' | 'easypaisa';

export interface PaymentMethod {
  kind: PaymentMethodKind;
  label: string;
  accountTitle: string;
  accountNumber: string;
  bankName: string | null;
  instructions: string | null;
}

export interface PaymentSettings {
  /** Approved methods only; empty until organizers supply details. */
  methods: PaymentMethod[];
  evidence: {
    allowedMimeTypes: string[];
    /** Maximum screenshot size in bytes (proposed 5 MB, owner to approve). */
    maxFileBytes: number;
  };
  /** `null` until organizers publish a refund policy. */
  refundPolicy: string | null;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string[];
  /** Optional internal link rendered under the answer. */
  link?: { label: string; to: string };
}

export interface EventInfo {
  name: string;
  edition: number;
  slogan: string;
  date: EventDate;
  venue: { name: string; shortName: string; city: string };
  organizerId: SocietyId;
  eligibility: string;
  format: string;
  contact: ContactDetails;
}

export interface EventContent {
  /** Schema version for the content structure. */
  schemaVersion: 1;
  event: EventInfo;
  societies: Society[];
  competitions: Competition[];
  sessions: Session[];
  community: CommunityProgram[];
  socialTicket: SocialTicketPricing;
  clashGroups: ClashGroup[];
  registration: RegistrationSettings;
  payment: PaymentSettings;
  faqs: FaqItem[];
}

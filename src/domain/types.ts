/**
 * Canonical event content types.
 *
 * Every event fact rendered by the site is described by these types and lives in
 * one dataset (`src/data/eventContent.ts`). Unknown facts are `null` or carry an
 * explicit `confirmed: false` flag so the UI can show "to be announced" states
 * instead of invented values.
 *
 * Source of truth: the organizers' updated brief of 10 Dec 2026 together with
 * their 13 review instructions (see DECISIONS.md, V-series).
 */

/** Integer amount in Pakistani rupees. */
export type AmountPKR = number;

/**
 * Divisions. `startup` was called `business` before the 10 Dec brief; the old
 * value is accepted as an alias wherever a category arrives from a URL.
 */
export const COMPETITION_CATEGORIES = ['tech', 'creative', 'startup', 'debate', 'gaming'] as const;
export type CompetitionCategory = (typeof COMPETITION_CATEGORIES)[number];

export const AFFILIATIONS = ['bulc', 'outsider'] as const;
export type Affiliation = (typeof AFFILIATIONS)[number];

/** Stable society IDs. `debates-bulc` is kept for the Debating Society so stored references stay valid. */
export type SocietyId =
  'gdgoc-bulc' | 'tedx-bahria' | 'owasp-bulc' | 'rizq-bulc' | 'debates-bulc' | 'canva-bulc';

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
 * Who the social policy covers (owner rules, 12 Dec 2026).
 * - `registrant`: the single registrant (individual formats).
 * - `every_member`: team entries, per person: an included ticket admits every
 *   registered member; an optional ticket is bought per selected member.
 */
export type SocialCoverage = 'registrant' | 'every_member';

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
  /** Block title, e.g. "Winning team opportunity". */
  title: string;
  /** Compact label for prize lines and tables, e.g. "RIZQ mentorship". */
  shortLabel: string;
  providedBy: SocietyId;
  items: string[];
  /** Caveats that must be shown with the package. */
  disclaimer: string;
  /** Optional supporting fact shown with the package. */
  context: string | null;
}

// ---------------------------------------------------------------------------
// Content sections
// ---------------------------------------------------------------------------

export interface ContentTable {
  caption: string;
  /** Header row; the first cell labels the row headers. */
  columns: string[];
  rows: string[][];
}

export interface ContentBlock {
  /** Optional sub-heading, e.g. "Permitted". */
  heading?: string;
  paragraphs?: string[];
  bullets?: string[];
  /** Ordered steps rendered as a flow. */
  steps?: string[];
  /** Weighted criteria, e.g. judging percentages. */
  weights?: { label: string; percent: number }[];
  /** Small data table, e.g. the PUBG Mobile placement points. */
  table?: ContentTable;
}

/** A section is either supplied content or `null` ("Details coming soon"). */
export type ContentSection = ContentBlock[] | null;

/** Mirrors the brief's competition page template: overview, rules, submission and judging. */
export interface CompetitionSections {
  overview: ContentSection;
  rules: ContentSection;
  submission: ContentSection;
  judging: ContentSection;
}

// ---------------------------------------------------------------------------
// Registration-specific configuration per competition
// ---------------------------------------------------------------------------

export type CapacityUnit = 'participants' | 'teams';

export interface CompetitionCapacity {
  /**
   * Maximum active (pending + confirmed) entries; `null` = no cap. Internal
   * only: seat counts and capacities are never shown publicly (F06).
   */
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
  | 'pitchDeck'
  | 'productVisuals'
  | 'prototypeLink'
  | 'inGameId';

export interface ExtraFieldConfig {
  key: ExtraFieldKey;
  label: string;
  required: boolean;
  /** Shown when the requirement still needs organizer confirmation. */
  pendingConfirmation: boolean;
  helpText?: string;
}

/**
 * Larger editorial presentation for headline formats (Launchpad Live and MUN,
 * reviewer F07/F08). Copy is condensed from the official rules.
 */
export interface FeatureHighlight {
  title: string;
  detail: string;
}

/** Larger editorial presentation for a headline competition (F07, F08). */
export interface CompetitionFeature {
  headline: string;
  /** Short scannable format facts, a few words each. */
  tags: string[];
  /** Benefit tiles; empty when the card derives them (e.g. awards). */
  highlights: FeatureHighlight[];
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
  groupId: CompetitionGroupId | null;
  icon: IconKey;
  entry: EntryFormat;
  fee: CompetitionFee;
  prizes: CompetitionPrizes;
  capacity: CompetitionCapacity;
  sections: CompetitionSections;
  /** Featured presentation on the home and listing pages; `null` for standard cards. */
  featured: CompetitionFeature | null;
  /** Extra registration fields collected for this competition. */
  extraFields: ExtraFieldConfig[];
  /** Per-competition registration switch. */
  registrationOpen: boolean;
  /** This competition's own deadline (ISO-8601 with offset, PKT); `null`/absent = none (D13). */
  registrationDeadline?: string | null;
  /**
   * A required submission handled outside registration (Launchpad Live's
   * pitch deck), shown on the competition page, in the form and on the
   * confirmation. Never names a deadline the organizers have not announced.
   */
  submissionNotice?: string;
  /** The organizers' official rules document, served as a public static file. */
  rulesDocument?: CompetitionDocument;
  visible: boolean;
}

/** A public download kept under `/downloads/`, never in private upload storage. */
export interface CompetitionDocument {
  /** Button text, e.g. "Download Competition Format". */
  label: string;
  /** Same-origin path under `/downloads/`. */
  href: string;
  /** File type and size shown beside the button, e.g. "Word document, 37 KB". */
  description: string;
}

export type CompetitionGroupId = 'gaming-arena';

export interface CompetitionGroup {
  id: CompetitionGroupId;
  name: string;
  societyId: SocietyId;
  /** Shared notes for every format in the group, e.g. equipment provided. */
  notes: string[];
}

// ---------------------------------------------------------------------------
// Societies and sessions
// ---------------------------------------------------------------------------

export type SocialPlatform = 'instagram' | 'linkedin' | 'facebook' | 'website' | 'x' | 'youtube';

/** A verified official link. Never a guessed handle or a placeholder. */
export interface SocialLink {
  platform: SocialPlatform;
  /** Accessible label, e.g. "OWASP BULC on Instagram". */
  label: string;
  url: string;
}

export type SocietyRole = 'organizer' | 'co-organizer';

/**
 * A supplied logo, prepared without recolouring or stretching. `background`
 * is the colour the artwork sits on, so tiles match it exactly (the TEDx and
 * GDGoC marks are white lettering on black).
 */
export interface LogoAsset {
  /** Same-origin path under `/assets/`. */
  src: string;
  width: number;
  height: number;
  /** Hex colour of the artwork's own background. */
  background: string;
}

export interface Society {
  id: SocietyId;
  name: string;
  shortName: string;
  role: SocietyRole;
  /** One-line description; `null` until supplied by the society. */
  description: string | null;
  /** Supplied logo; `null` renders a neutral placeholder. */
  logo: LogoAsset | null;
  /** Approved social links only; empty until supplied. */
  links: SocialLink[];
  /** Short public credit for what the society runs. */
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
  /** Speaker cards render only for listed speakers; none are shown while empty. */
  speakers: Speaker[];
  speakersConfirmed: boolean;
  visible: boolean;
}

// ---------------------------------------------------------------------------
// Event-level configuration
// ---------------------------------------------------------------------------

export interface EventDate {
  /** Calendar date (YYYY-MM-DD) in the event time zone; shown only once confirmed. */
  proposedDate: string | null;
  confirmed: boolean;
  /**
   * ISO-8601 start timestamp with offset, once organizers announce one. While
   * `null`, a confirmed date counts down to the start of the event day.
   */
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

/**
 * DJ Night, the event social (renamed from "the BULCATHON social"). Competition
 * fee policies keep the field name `social` for the DJ Night ticket so stored
 * quotes stay readable.
 */
export interface DjNightContent {
  name: string;
  /** Standalone ticket price (no competition) by affiliation. */
  standalone: Record<Affiliation, AmountPKR>;
  /** Optional add-on price for BULC students in competitions other than MUN. */
  bulcAddOn: AmountPKR;
  /** Official description. */
  description: string;
  /** Who can attend, verbatim from the brief. */
  attendance: string;
}

export interface GeneralRule {
  id: string;
  title: string;
  text: string;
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
  /**
   * Live site only: the signed-in organizer may submit test registrations
   * while public registration is still switched off.
   */
  organizerTestMode?: boolean;
  /** Bumped whenever fees or registration rules change. */
  configVersion: number;
  /**
   * Whether a registration may be submitted with nothing to pay (e.g. a 100 %
   * discount). `false` until the organizers approve a review flow (V4).
   */
  allowZeroPayable: boolean;
  /** Launchpad Live upload limits (proposed; organizers to confirm, open question V8). */
  uploads: {
    pitchDeck: UploadRule;
    productVisuals: UploadRule & { maxFiles: number };
  };
}

export interface UploadRule {
  /** Lower-case extensions including the dot, e.g. `.pdf`. */
  allowedExtensions: string[];
  allowedMimeTypes: string[];
  maxFileBytes: number;
  /** Human-readable list for hints, e.g. "PDF, PPT or PPTX". */
  label: string;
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
  /** Year shown with the name, e.g. 2026. */
  edition: number;
  /** e.g. "First edition". */
  editionLabel: string;
  slogan: string;
  /** Official About copy. */
  about: string;
  /**
   * Official invitation copy as paragraphs (the text is unchanged apart from
   * the reviewers' wording overrides).
   */
  invitation: string[];
  date: EventDate;
  /** Host venue. Its logo is shown separately from the societies. */
  venue: { name: string; shortName: string; city: string; logo: LogoAsset | null };
  organizerId: SocietyId;
  eligibility: string;
  contact: ContactDetails;
}

export interface EventContent {
  /** Schema version for the content structure. */
  schemaVersion: 1;
  event: EventInfo;
  societies: Society[];
  competitions: Competition[];
  groups: CompetitionGroup[];
  sessions: Session[];
  djNight: DjNightContent;
  generalRules: GeneralRule[];
  clashGroups: ClashGroup[];
  registration: RegistrationSettings;
  payment: PaymentSettings;
  faqs: FaqItem[];
}

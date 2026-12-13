import { resolveContentTokens } from './content';
import { parseTimestamp } from './eventDate';
import type { AffiliationFee, Competition, EventContent, LogoAsset, SocialLink } from './types';
import { AFFILIATIONS, COMPETITION_CATEGORIES } from './types';

export interface ContentIssue {
  /** Dotted path to the offending value, e.g. `competitions[ctf].fee.bulc.amount`. */
  path: string;
  message: string;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Sanity ceiling for a single fee; anything above is almost certainly a typo. */
const MAX_REASONABLE_FEE = 100_000;
const MAX_TEAM_SIZE = 10;
const MAX_FEATURE_TAG_LENGTH = 40;
const TEAM_FEE_BASES: Competition['fee']['basis'][] = ['per_team', 'per_squad'];

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isPositiveInteger(value: unknown): value is number {
  return isNonNegativeInteger(value) && value > 0;
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function findDuplicates<T>(values: T[]): T[] {
  const seen = new Set<T>();
  const duplicates = new Set<T>();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates];
}

function checkLinks(links: SocialLink[], path: string, issues: ContentIssue[]) {
  links.forEach((link, index) => {
    if (!isHttpsUrl(link.url)) {
      issues.push({ path: `${path}[${index}].url`, message: 'Links must be absolute https URLs.' });
    }
    if (!link.label.trim()) {
      issues.push({ path: `${path}[${index}].label`, message: 'Links need an accessible label.' });
    }
  });
}

const HEX_COLOUR = /^#[0-9a-f]{6}$/i;

function checkLogo(logo: LogoAsset | null, path: string, issues: ContentIssue[]) {
  if (!logo) return;
  if (!logo.src.startsWith('/assets/') || logo.src.includes('..')) {
    issues.push({
      path: `${path}.src`,
      message: 'Logos must be same-origin files under /assets/.',
    });
  }
  if (!isPositiveInteger(logo.width) || !isPositiveInteger(logo.height)) {
    issues.push({ path, message: 'Logos need explicit pixel dimensions.' });
  }
  if (!HEX_COLOUR.test(logo.background)) {
    issues.push({ path: `${path}.background`, message: 'Logo background must be a hex colour.' });
  }
}

function checkFee(fee: AffiliationFee, path: string, issues: ContentIssue[]) {
  if (!isNonNegativeInteger(fee.amount)) {
    issues.push({
      path: `${path}.amount`,
      message: 'Fee must be a non-negative integer PKR amount.',
    });
  } else if (fee.amount > MAX_REASONABLE_FEE) {
    issues.push({ path: `${path}.amount`, message: `Fee exceeds ${MAX_REASONABLE_FEE} PKR.` });
  }
}

function checkCompetition(
  competition: Competition,
  societyIds: Set<string>,
  groupIds: Set<string>,
  issues: ContentIssue[],
) {
  const base = `competitions[${competition.id}]`;

  if (!SLUG_PATTERN.test(competition.id)) {
    issues.push({ path: `${base}.id`, message: 'ID must be a lowercase kebab-case slug.' });
  }
  if (competition.slug !== competition.id) {
    issues.push({ path: `${base}.slug`, message: 'Slug must equal the competition ID.' });
  }
  if (!competition.name.trim() || !competition.shortName.trim()) {
    issues.push({ path: `${base}.name`, message: 'Name and short name are required.' });
  }
  if (!COMPETITION_CATEGORIES.includes(competition.category)) {
    issues.push({
      path: `${base}.category`,
      message: `Unknown category "${competition.category}".`,
    });
  }
  if (!societyIds.has(competition.societyId)) {
    issues.push({
      path: `${base}.societyId`,
      message: `References unknown society "${competition.societyId}".`,
    });
  }

  const document = competition.rulesDocument;
  if (
    document &&
    (!/^\/downloads\/[a-z0-9-]+\.(docx|pdf)$/.test(document.href) || !document.label.trim())
  ) {
    issues.push({
      path: `${base}.rulesDocument`,
      message: 'Rules documents need a label and a public file under /downloads/.',
    });
  }

  if (competition.groupId !== null && !groupIds.has(competition.groupId)) {
    issues.push({
      path: `${base}.groupId`,
      message: `References unknown group "${competition.groupId}".`,
    });
  }

  // Entry format and fee basis must agree.
  const { entry, fee } = competition;
  const isTeamBasis = TEAM_FEE_BASES.includes(fee.basis);
  if (entry.kind === 'team') {
    if (!isPositiveInteger(entry.minMembers) || !isPositiveInteger(entry.maxMembers)) {
      issues.push({ path: `${base}.entry`, message: 'Team sizes must be positive integers.' });
    } else if (entry.minMembers > entry.maxMembers) {
      issues.push({ path: `${base}.entry`, message: 'Minimum team size exceeds maximum.' });
    } else if (entry.maxMembers > MAX_TEAM_SIZE) {
      issues.push({ path: `${base}.entry`, message: `Team size exceeds ${MAX_TEAM_SIZE}.` });
    }
    if (!isTeamBasis) {
      issues.push({
        path: `${base}.fee.basis`,
        message: 'Team entries need a per-team fee basis.',
      });
    }
  } else if (isTeamBasis) {
    issues.push({
      path: `${base}.fee.basis`,
      message: 'Individual entries cannot use a per-team fee basis.',
    });
  }

  for (const affiliation of AFFILIATIONS) {
    const affiliationFee = fee[affiliation];
    checkFee(affiliationFee, `${base}.fee.${affiliation}`, issues);
    if (entry.kind === 'individual' && affiliationFee.socialCoverage !== 'registrant') {
      issues.push({
        path: `${base}.fee.${affiliation}.socialCoverage`,
        message: 'Individual entries must cover the registrant.',
      });
    }
  }

  // Prizes count once per entry; cash amounts must be positive integers.
  const { winner, runnerUp, additional } = competition.prizes;
  for (const [key, award] of [
    ['winner', winner],
    ['runnerUp', runnerUp],
  ] as const) {
    if (!isPositiveInteger(award.amount)) {
      issues.push({
        path: `${base}.prizes.${key}.amount`,
        message: 'Cash prizes must be positive integers.',
      });
    }
  }
  if (isPositiveInteger(winner.amount) && isPositiveInteger(runnerUp.amount)) {
    if (runnerUp.amount > winner.amount) {
      issues.push({ path: `${base}.prizes`, message: 'Runner-up prize exceeds winner prize.' });
    }
  }
  additional.forEach((award, index) => {
    if (award.amount !== null && !isPositiveInteger(award.amount)) {
      issues.push({
        path: `${base}.prizes.additional[${index}].amount`,
        message: 'Additional cash awards must be positive integers or null.',
      });
    }
  });
  if (competition.prizes.opportunityPackage) {
    const { providedBy } = competition.prizes.opportunityPackage;
    if (!societyIds.has(providedBy)) {
      issues.push({
        path: `${base}.prizes.opportunityPackage.providedBy`,
        message: `References unknown society "${providedBy}".`,
      });
    }
  }

  // Capacity.
  const { cap, unit } = competition.capacity;
  if (cap !== null && !isPositiveInteger(cap)) {
    issues.push({
      path: `${base}.capacity.cap`,
      message: 'Seat cap must be a positive integer or null.',
    });
  }
  if (entry.kind === 'team' && unit !== 'teams') {
    issues.push({
      path: `${base}.capacity.unit`,
      message: 'Team formats must count capacity in teams.',
    });
  }
  if (entry.kind === 'individual' && unit !== 'participants') {
    issues.push({
      path: `${base}.capacity.unit`,
      message: 'Individual formats must count capacity in participants.',
    });
  }

  // Judging weights, when supplied, must add up to 100%.
  competition.sections.judging?.forEach((block, index) => {
    if (block.weights) {
      const sum = block.weights.reduce((total, weight) => total + weight.percent, 0);
      if (sum !== 100) {
        issues.push({
          path: `${base}.sections.judging[${index}].weights`,
          message: `Judging weights add up to ${sum}%, expected 100%.`,
        });
      }
    }
  });

  const duplicateFields = findDuplicates(competition.extraFields.map((field) => field.key));
  if (duplicateFields.length > 0) {
    issues.push({
      path: `${base}.extraFields`,
      message: `Duplicate extra fields: ${duplicateFields.join(', ')}.`,
    });
  }

  // Featured cards stay scannable: short tags, titled highlights.
  if (competition.featured) {
    const { headline, tags, highlights } = competition.featured;
    if (!headline.trim()) {
      issues.push({ path: `${base}.featured.headline`, message: 'Featured headline is required.' });
    }
    if (tags.some((tag) => !tag.trim() || tag.length > MAX_FEATURE_TAG_LENGTH)) {
      issues.push({
        path: `${base}.featured.tags`,
        message: `Feature tags must be 1–${MAX_FEATURE_TAG_LENGTH} characters.`,
      });
    }
    if (highlights.some((item) => !item.title.trim() || !item.detail.trim())) {
      issues.push({
        path: `${base}.featured.highlights`,
        message: 'Feature highlights need a title and detail.',
      });
    }
  }
}

/**
 * Validates canonical event content and returns every problem found.
 * An empty array means the content is internally consistent.
 */
export function validateEventContent(content: EventContent): ContentIssue[] {
  const issues: ContentIssue[] = [];

  // Societies.
  const societyIds = new Set(content.societies.map((society) => society.id));
  for (const duplicate of findDuplicates(content.societies.map((society) => society.id))) {
    issues.push({ path: 'societies', message: `Duplicate society ID "${duplicate}".` });
  }
  const organizerRoles = content.societies
    .filter((society) => society.role === 'organizer')
    .map((society) => society.id);
  const { organizerIds } = content.event;
  if (organizerIds.length === 0) {
    issues.push({ path: 'event.organizerIds', message: 'At least one organizer is required.' });
  }
  for (const duplicate of findDuplicates(organizerIds)) {
    issues.push({
      path: 'event.organizerIds',
      message: `Organizer "${duplicate}" is listed twice.`,
    });
  }
  if (
    organizerRoles.length !== new Set(organizerIds).size ||
    organizerRoles.some((id) => !organizerIds.includes(id))
  ) {
    issues.push({
      path: 'event.organizerIds',
      message: 'Event organizers must be exactly the societies with the organizer role.',
    });
  }
  content.societies.forEach((society) => {
    checkLinks(society.links, `societies[${society.id}].links`, issues);
    checkLogo(society.logo, `societies[${society.id}].logo`, issues);
  });
  checkLogo(content.event.venue.logo, 'event.venue.logo', issues);

  // Competitions.
  for (const duplicate of findDuplicates(
    content.competitions.map((competition) => competition.id),
  )) {
    issues.push({ path: 'competitions', message: `Duplicate competition ID "${duplicate}".` });
  }
  const groupIds = new Set<string>(content.groups.map((group) => group.id));
  for (const group of content.groups) {
    if (!societyIds.has(group.societyId)) {
      issues.push({
        path: `groups[${group.id}].societyId`,
        message: `References unknown society "${group.societyId}".`,
      });
    }
  }
  for (const competition of content.competitions) {
    checkCompetition(competition, societyIds, groupIds, issues);
  }

  // Sessions.
  for (const duplicate of findDuplicates(content.sessions.map((session) => session.id))) {
    issues.push({ path: 'sessions', message: `Duplicate session ID "${duplicate}".` });
  }
  for (const session of content.sessions) {
    if (!societyIds.has(session.societyId)) {
      issues.push({
        path: `sessions[${session.id}].societyId`,
        message: `References unknown society "${session.societyId}".`,
      });
    }
    if (session.speakersConfirmed && session.speakers.length === 0) {
      issues.push({
        path: `sessions[${session.id}].speakers`,
        message: 'Speakers are marked confirmed but none are listed.',
      });
    }
  }

  // Clash groups.
  const competitionIds = new Set<string>(content.competitions.map((competition) => competition.id));
  for (const duplicate of findDuplicates(content.clashGroups.map((group) => group.id))) {
    issues.push({ path: 'clashGroups', message: `Duplicate clash group ID "${duplicate}".` });
  }
  for (const group of content.clashGroups) {
    for (const id of group.competitionIds) {
      if (!competitionIds.has(id)) {
        issues.push({
          path: `clashGroups[${group.id}]`,
          message: `References unknown competition "${id}".`,
        });
      }
    }
    for (const duplicate of findDuplicates(group.competitionIds)) {
      issues.push({
        path: `clashGroups[${group.id}]`,
        message: `Lists competition "${duplicate}" more than once.`,
      });
    }
  }

  // DJ Night ticket pricing.
  for (const affiliation of AFFILIATIONS) {
    if (!isNonNegativeInteger(content.djNight.standalone[affiliation])) {
      issues.push({
        path: `djNight.standalone.${affiliation}`,
        message: 'DJ Night ticket price must be a non-negative integer.',
      });
    }
  }
  if (!isNonNegativeInteger(content.djNight.bulcAddOn)) {
    issues.push({
      path: 'djNight.bulcAddOn',
      message: 'DJ Night add-on price must be a non-negative integer.',
    });
  }

  // Event date.
  const { date } = content.event;
  if (date.proposedDate !== null && !/^\d{4}-\d{2}-\d{2}$/.test(date.proposedDate)) {
    issues.push({ path: 'event.date.proposedDate', message: 'Proposed date must be YYYY-MM-DD.' });
  }
  if (date.confirmed && date.proposedDate === null && date.startsAt === null) {
    issues.push({
      path: 'event.date',
      message: 'A confirmed date needs a calendar date or a start time.',
    });
  }
  for (const key of ['startsAt', 'endsAt'] as const) {
    if (date[key] !== null && !parseTimestamp(date[key])) {
      issues.push({
        path: `event.date.${key}`,
        message: 'Timestamps must be ISO-8601 with an explicit offset.',
      });
    }
  }
  const startsAt = parseTimestamp(date.startsAt);
  const endsAt = parseTimestamp(date.endsAt);
  if (startsAt && endsAt && endsAt <= startsAt) {
    issues.push({ path: 'event.date.endsAt', message: 'End time must be after start time.' });
  }

  // Contact details: real destinations only.
  const { contact } = content.event;
  if (contact.email !== null && !EMAIL_PATTERN.test(contact.email)) {
    issues.push({ path: 'event.contact.email', message: 'Contact email is not a valid address.' });
  }
  if (contact.instagram) {
    checkLinks([contact.instagram], 'event.contact.instagram', issues);
  }

  // Registration and payment settings.
  const { registration, payment } = content;
  if (registration.deadline !== null && !parseTimestamp(registration.deadline)) {
    issues.push({
      path: 'registration.deadline',
      message: 'Deadline must be ISO-8601 with an explicit offset.',
    });
  }
  if (!isPositiveInteger(registration.configVersion)) {
    issues.push({
      path: 'registration.configVersion',
      message: 'Config version must be a positive integer.',
    });
  }
  if (registration.liveRegistrationEnabled && payment.methods.length === 0) {
    issues.push({
      path: 'registration.liveRegistrationEnabled',
      message: 'Live registration cannot be enabled without approved payment methods.',
    });
  }
  const { pitchDeck, productVisuals } = registration.uploads;
  for (const [key, rule] of [
    ['pitchDeck', pitchDeck],
    ['productVisuals', productVisuals],
  ] as const) {
    const path = `registration.uploads.${key}`;
    if (!isPositiveInteger(rule.maxFileBytes)) {
      issues.push({ path, message: 'Maximum file size must be positive.' });
    }
    if (rule.allowedExtensions.length === 0 || rule.allowedMimeTypes.length === 0) {
      issues.push({ path, message: 'At least one file type must be allowed.' });
    }
    if (rule.allowedExtensions.some((ext) => !/^\.[a-z0-9]+$/.test(ext))) {
      issues.push({ path, message: 'Extensions must be lower case and start with a dot.' });
    }
  }
  if (!isPositiveInteger(productVisuals.maxFiles)) {
    issues.push({
      path: 'registration.uploads.productVisuals.maxFiles',
      message: 'Maximum number of visuals must be positive.',
    });
  }
  if (!isPositiveInteger(payment.evidence.maxFileBytes)) {
    issues.push({
      path: 'payment.evidence.maxFileBytes',
      message: 'Maximum file size must be positive.',
    });
  }
  if (
    payment.evidence.allowedMimeTypes.length === 0 ||
    payment.evidence.allowedMimeTypes.some((type) => !type.startsWith('image/'))
  ) {
    issues.push({
      path: 'payment.evidence.allowedMimeTypes',
      message: 'Payment evidence must allow one or more image types only.',
    });
  }
  payment.methods.forEach((method, index) => {
    if (!method.accountTitle.trim() || !method.accountNumber.trim()) {
      issues.push({
        path: `payment.methods[${index}]`,
        message: 'Payment methods need an account title and number.',
      });
    }
  });

  // General rules: unique IDs and fully resolvable tokens.
  if (content.event.invitation.length === 0 || content.event.invitation.some((p) => !p.trim())) {
    issues.push({ path: 'event.invitation', message: 'Invitation paragraphs must not be empty.' });
  }

  for (const duplicate of findDuplicates(content.generalRules.map((rule) => rule.id))) {
    issues.push({ path: 'generalRules', message: `Duplicate rule ID "${duplicate}".` });
  }
  for (const rule of content.generalRules) {
    if (/\{\{.*?\}\}/.test(resolveContentTokens(rule.text, content))) {
      issues.push({
        path: `generalRules[${rule.id}].text`,
        message: 'Rule contains an unknown {{token}}.',
      });
    }
  }

  // FAQs: unique IDs and fully resolvable tokens.
  for (const duplicate of findDuplicates(content.faqs.map((faq) => faq.id))) {
    issues.push({ path: 'faqs', message: `Duplicate FAQ ID "${duplicate}".` });
  }
  for (const faq of content.faqs) {
    faq.answer.forEach((paragraph, index) => {
      if (/\{\{.*?\}\}/.test(resolveContentTokens(paragraph, content))) {
        issues.push({
          path: `faqs[${faq.id}].answer[${index}]`,
          message: 'Answer contains an unknown {{token}}.',
        });
      }
    });
  }

  return issues;
}

export class InvalidContentError extends Error {
  readonly issues: ContentIssue[];

  constructor(issues: ContentIssue[]) {
    super(
      `Event content failed validation:\n${issues.map((issue) => `- ${issue.path}: ${issue.message}`).join('\n')}`,
    );
    this.name = 'InvalidContentError';
    this.issues = issues;
  }
}

/** Throws `InvalidContentError` if the content has any issue. */
export function assertValidEventContent(content: EventContent): void {
  const issues = validateEventContent(content);
  if (issues.length > 0) {
    throw new InvalidContentError(issues);
  }
}

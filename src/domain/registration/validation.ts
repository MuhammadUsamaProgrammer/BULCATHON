import type { Affiliation, Competition, PaymentSettings, UploadRule } from '../types';
import { isSyntheticCnic, normalizeCnic, SYNTHETIC_CNIC_PREFIX } from './cnic';
import { normalizeEmail, normalizePhone, type PersonIdentity, toIdentity } from './identity';
import type {
  FileMeta,
  IndividualExtras,
  ParticipantDetails,
  RegistrationMode,
  SenderAccountDetails,
  TeamInput,
} from './types';

/** Field errors keyed by dotted path, e.g. `team.members.1.phone`. */
export type FieldErrors = Record<string, string>;

const MAX_TEXT = 120;
const MAX_LONG_TEXT = 600;

function required(value: string, label: string, max = MAX_TEXT): string | null {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length > max) return `${label} must be ${max} characters or fewer.`;
  return null;
}

function optional(value: string, label: string, max = MAX_TEXT): string | null {
  return value.trim().length > max ? `${label} must be ${max} characters or fewer.` : null;
}

function set(errors: FieldErrors, path: string, message: string | null) {
  if (message) errors[path] = message;
}

const EMAIL_MESSAGE = 'Enter a valid email address, e.g. name@example.com.';
const PHONE_MESSAGE = 'Enter a valid WhatsApp number, e.g. 0300 1234567 or +92 300 1234567.';

export function validateEmailField(value: string, label = 'Email'): string | null {
  if (!value.trim()) return `${label} is required.`;
  return normalizeEmail(value) ? null : EMAIL_MESSAGE;
}

export function validatePhoneField(value: string, label = 'WhatsApp number'): string | null {
  if (!value.trim()) return `${label} is required.`;
  return normalizePhone(value) ? null : PHONE_MESSAGE;
}

/** Options shared by identity checks. */
export interface IdentityOptions {
  /**
   * Demo mode accepts only synthetic CNICs (prefix 00000), so a public mock
   * never takes a real one.
   */
  demo: boolean;
}

/** CNIC: 13 digits, with or without dashes. A format check, not verification. */
export function validateCnicField(
  value: string,
  label: string,
  { demo }: IdentityOptions,
): string | null {
  if (!value.trim()) return `${label} is required for students from other universities.`;
  const digits = normalizeCnic(value);
  if (!digits) return `Enter ${label} as 13 digits, e.g. 12345-1234567-1 or 1234512345671.`;
  if (demo && !isSyntheticCnic(digits)) {
    return `This demo only accepts synthetic CNICs starting with ${SYNTHETIC_CNIC_PREFIX}. Never enter a real CNIC here — use the sample button.`;
  }
  return null;
}

/**
 * Which personal fields apply. Competition entries need university details;
 * a DJ Night ticket only needs contact details plus the fee-tier check (BULC
 * enrollment number or outsider CNIC), and university is optional for outsiders.
 */
export function participantFieldsFor(mode: RegistrationMode, affiliation: Affiliation) {
  const competition = mode === 'competition';
  return {
    university: competition ? 'required' : affiliation === 'outsider' ? 'optional' : 'fixed',
    studyDetails: competition,
    enrollmentNumber: affiliation === 'bulc',
    cnic: affiliation === 'outsider',
  } as const;
}

/** Step 2: the registrant's (or captain's) details. */
export function validateParticipant(
  mode: RegistrationMode,
  affiliation: Affiliation,
  participant: ParticipantDetails,
  options: IdentityOptions,
): FieldErrors {
  const errors: FieldErrors = {};
  const fields = participantFieldsFor(mode, affiliation);
  set(errors, 'participant.fullName', required(participant.fullName, 'Full name'));
  set(errors, 'participant.email', validateEmailField(participant.email));
  set(errors, 'participant.phone', validatePhoneField(participant.phone));
  set(
    errors,
    'participant.university',
    fields.university === 'required'
      ? required(participant.university, 'University')
      : optional(participant.university, 'University'),
  );
  if (fields.studyDetails) {
    set(
      errors,
      'participant.department',
      required(participant.department, 'Department or program'),
    );
    set(errors, 'participant.semester', required(participant.semester, 'Semester', 20));
  }
  if (fields.cnic) {
    set(errors, 'participant.cnic', validateCnicField(participant.cnic, 'CNIC', options));
  }
  if (fields.enrollmentNumber) {
    const enrollment = participant.enrollmentNumber.trim();
    if (!enrollment) {
      errors['participant.enrollmentNumber'] = 'Enrollment number is required for BULC students.';
    } else if (!/^[A-Za-z0-9][A-Za-z0-9\-/ ]{2,29}$/.test(enrollment)) {
      errors['participant.enrollmentNumber'] =
        'Use 3–30 letters, numbers, spaces, hyphens or slashes.';
    }
  }
  return errors;
}

/** Validates a selected file against allowed image types and size. */
export function validateImageFile(
  file: FileMeta | null,
  settings: PaymentSettings['evidence'],
  label: string,
  isRequired: boolean,
): string | null {
  if (!file) return isRequired ? `${label} is required.` : null;
  if (!settings.allowedMimeTypes.includes(file.type)) {
    return `${label} must be a JPEG, PNG or WebP image.`;
  }
  if (file.size > settings.maxFileBytes) {
    const limitMb = Math.round((settings.maxFileBytes / (1024 * 1024)) * 10) / 10;
    return `${label} must be ${limitMb} MB or smaller.`;
  }
  if (file.size === 0) return `${label} appears to be empty.`;
  return null;
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
}

/**
 * Checks a file against an upload rule. The extension must be allowed, and so
 * must the browser-reported type when one is given (some systems report none
 * for presentations).
 */
export function validateUpload(
  file: FileMeta | null,
  rule: UploadRule,
  label: string,
  isRequired: boolean,
): string | null {
  if (!file) return isRequired ? `${label} is required.` : null;
  const typeOk = file.type === '' || rule.allowedMimeTypes.includes(file.type);
  if (!rule.allowedExtensions.includes(extensionOf(file.name)) || !typeOk) {
    return `${label} must be ${rule.label}.`;
  }
  if (file.size === 0) return `${label} appears to be empty.`;
  if (file.size > rule.maxFileBytes) {
    const limitMb = Math.round((rule.maxFileBytes / (1024 * 1024)) * 10) / 10;
    return `${label} must be ${limitMb} MB or smaller.`;
  }
  return null;
}

/** Launchpad Live: a required pitch deck and up to `maxFiles` optional visuals. */
export function validatePitchFiles(
  deck: FileMeta | null,
  visuals: FileMeta[],
  uploads: { pitchDeck: UploadRule; productVisuals: UploadRule & { maxFiles: number } },
): FieldErrors {
  const errors: FieldErrors = {};
  set(errors, 'pitch.deck', validateUpload(deck, uploads.pitchDeck, 'Pitch deck', true));
  if (visuals.length > uploads.productVisuals.maxFiles) {
    errors['pitch.visuals'] = `Add up to ${uploads.productVisuals.maxFiles} product visuals.`;
  } else {
    const firstError = visuals
      .map((file) => validateUpload(file, uploads.productVisuals, `${file.name}`, false))
      .find(Boolean);
    if (firstError) errors['pitch.visuals'] = firstError;
  }
  return errors;
}

/** Optional http(s) link. */
export function validateOptionalLink(value: string, label: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > 300) return `${label} must be 300 characters or fewer.`;
  try {
    const url = new URL(trimmed);
    if (url.protocol === 'https:' || url.protocol === 'http:') return null;
  } catch {
    // Fall through to the message below.
  }
  return `${label} must be a full web address starting with https://.`;
}

/**
 * Team members (excluding the captain) for team competitions: size bounds,
 * required fields per format and duplicate identities within the team,
 * counting the captain exactly once.
 */
export function validateTeam(
  competition: Competition,
  participant: ParticipantDetails,
  team: TeamInput,
  options: IdentityOptions,
): FieldErrors {
  const errors: FieldErrors = {};
  if (competition.entry.kind !== 'team') return errors;
  const { minMembers, maxMembers, unitNoun } = competition.entry;
  const field = (key: string) => competition.extraFields.find((config) => config.key === key);
  const inGameId = field('inGameId');
  const isPubg = Boolean(inGameId);
  const unit = unitNoun[0]?.toUpperCase() + unitNoun.slice(1);

  if (field('teamName')) {
    set(errors, 'team.teamName', required(team.teamName, `${unit} name`, 60));
  }

  const size = team.members.length + 1;
  if (size < minMembers || size > maxMembers) {
    errors['team.size'] =
      minMembers === maxMembers
        ? `A ${unitNoun} must have exactly ${maxMembers} members, including you.`
        : `A ${unitNoun} must have ${minMembers}–${maxMembers} members, including you.`;
  }

  const check = (value: string, label: string, required_: boolean | undefined, max: number) =>
    required_ ? required(value, label, max) : optional(value, label, max);

  if (inGameId) {
    set(
      errors,
      'team.captainInGameId',
      check(team.captainInGameId, 'Your in-game name / ID', inGameId.required, 40),
    );
  }
  const startupName = field('startupName');
  if (startupName) {
    set(
      errors,
      'team.startupName',
      check(team.startupName, 'Startup or idea name', startupName.required, 80),
    );
  }
  const description = field('startupDescription');
  if (description) {
    set(
      errors,
      'team.startupDescription',
      check(team.startupDescription, 'Startup description', description.required, MAX_LONG_TEXT),
    );
  }
  if (field('prototypeLink')) {
    set(
      errors,
      'team.prototypeLink',
      validateOptionalLink(team.prototypeLink, 'Prototype or demo link'),
    );
  }

  team.members.forEach((member, index) => {
    const base = `team.members.${index}`;
    const label = `Member ${index + 2}`;
    set(errors, `${base}.name`, required(member.name, `${label} name`));
    set(errors, `${base}.phone`, validatePhoneField(member.phone, `${label} WhatsApp number`));
    set(errors, `${base}.university`, required(member.university, `${label} university`));
    if (member.affiliation === 'outsider') {
      set(errors, `${base}.cnic`, validateCnicField(member.cnic, `${label} CNIC`, options));
    }
    if (inGameId) {
      set(
        errors,
        `${base}.inGameId`,
        check(member.inGameId, `${label} in-game name / ID`, inGameId.required, 40),
      );
    }
    if (isPubg) {
      if (member.email.trim()) {
        set(errors, `${base}.email`, normalizeEmail(member.email) ? null : EMAIL_MESSAGE);
      }
    } else {
      set(errors, `${base}.email`, validateEmailField(member.email, `${label} email`));
    }
  });

  // Duplicate identities within the submission (captain counted once).
  const people: PersonIdentity[] = [
    toIdentity('you', participant.email, participant.phone),
    ...team.members.map((member, index) =>
      toIdentity(`member ${index + 2}`, member.email, member.phone),
    ),
  ];
  people.forEach((person, index) => {
    if (index === 0) return;
    const earlier = people.slice(0, index);
    const base = `team.members.${index - 1}`;
    const emailTwin = person.email && earlier.find((other) => other.email === person.email);
    const phoneTwin = person.phone && earlier.find((other) => other.phone === person.phone);
    if (emailTwin && !errors[`${base}.email`]) {
      errors[`${base}.email`] = `This email is already used by ${emailTwin.label}.`;
    }
    if (phoneTwin && !errors[`${base}.phone`]) {
      errors[`${base}.phone`] = `This number is already used by ${phoneTwin.label}.`;
    }
  });

  // The same CNIC cannot belong to two people in one submission.
  const cnics = [participant.cnic, ...team.members.map((member) => member.cnic)].map(
    (value) => normalizeCnic(value) ?? '',
  );
  cnics.forEach((cnic, index) => {
    if (index === 0 || !cnic) return;
    const twin = cnics.slice(0, index).indexOf(cnic);
    const path = `team.members.${index - 1}.cnic`;
    if (twin >= 0 && !errors[path]) {
      errors[path] = `This CNIC is already used by ${twin === 0 ? 'you' : `member ${twin + 1}`}.`;
    }
  });

  return errors;
}

/** Optional extras for individual formats; requirements come from config. */
export function validateExtras(
  competition: Competition,
  extras: Partial<IndividualExtras>,
): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of competition.extraFields) {
    if (
      field.key !== 'gamingHandle' &&
      field.key !== 'munExperience' &&
      field.key !== 'munPortfolioPreference'
    ) {
      continue;
    }
    const value = extras[field.key] ?? '';
    set(
      errors,
      `extras.${field.key}`,
      field.required ? required(value, field.label, 300) : optional(value, field.label, 300),
    );
  }
  return errors;
}

/** Bank transaction IDs: letters, digits, hyphens and slashes. */
const TRANSACTION_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\-/ ]{2,38}[A-Za-z0-9]$/;

/** Normalized transaction ID used to stop one payment being reused (D12). */
export function normalizeTransactionId(raw: string): string {
  return raw
    .trim()
    .replace(/[\s\-/]/g, '')
    .toUpperCase();
}

/** Step 6: payment details (D10) and the payment screenshot. */
export function validatePayment(
  sender: SenderAccountDetails,
  screenshot: FileMeta | null,
  settings: PaymentSettings['evidence'],
): FieldErrors {
  const errors: FieldErrors = {};
  set(errors, 'payment.sender.senderName', required(sender.senderName, 'Sender name', 80));
  const transactionId = sender.transactionId.trim();
  if (!transactionId) {
    errors['payment.sender.transactionId'] = 'Transaction ID is required.';
  } else if (!TRANSACTION_ID_PATTERN.test(transactionId)) {
    errors['payment.sender.transactionId'] =
      'Enter the transaction ID as shown on your receipt (4–40 letters, numbers, hyphens or slashes).';
  }
  const paid = sender.paidAmount.trim().replace(/,/g, '');
  if (!paid) {
    errors['payment.sender.paidAmount'] = 'Amount paid is required.';
  } else if (!/^\d{1,7}$/.test(paid) || Number(paid) < 1) {
    errors['payment.sender.paidAmount'] = 'Enter the amount paid in whole rupees.';
  }
  set(
    errors,
    'payment.screenshot',
    validateImageFile(screenshot, settings, 'Payment screenshot', true),
  );
  return errors;
}

/** Identities of everyone named in a submission, for clash and duplicate checks. */
export function submissionIdentities(
  participant: ParticipantDetails,
  team: TeamInput | null,
): PersonIdentity[] {
  return [
    toIdentity('You', participant.email, participant.phone),
    ...(team?.members ?? []).map((member, index) =>
      toIdentity(
        `Member ${index + 2} (${member.name.trim() || 'unnamed'})`,
        member.email,
        member.phone,
      ),
    ),
  ];
}

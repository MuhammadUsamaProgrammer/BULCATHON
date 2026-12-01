import type { Affiliation, Competition, PaymentSettings } from '../types';
import { normalizeEmail, normalizePhone, type PersonIdentity, toIdentity } from './identity';
import type { FileMeta, IndividualExtras, ParticipantDetails, TeamInput } from './types';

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

/** Step 2: the registrant's (or captain's) details. */
export function validateParticipant(
  affiliation: Affiliation,
  participant: ParticipantDetails,
): FieldErrors {
  const errors: FieldErrors = {};
  set(errors, 'participant.fullName', required(participant.fullName, 'Full name'));
  set(errors, 'participant.email', validateEmailField(participant.email));
  set(errors, 'participant.phone', validatePhoneField(participant.phone));
  set(errors, 'participant.university', required(participant.university, 'University'));
  set(errors, 'participant.department', required(participant.department, 'Department or program'));
  set(errors, 'participant.semester', required(participant.semester, 'Semester', 20));
  if (affiliation === 'bulc') {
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

/**
 * Team members (excluding the captain) for team competitions: size bounds,
 * required fields per format and duplicate identities within the team,
 * counting the captain exactly once.
 */
export function validateTeam(
  competition: Competition,
  participant: ParticipantDetails,
  team: TeamInput,
): FieldErrors {
  const errors: FieldErrors = {};
  if (competition.entry.kind !== 'team') return errors;
  const { minMembers, maxMembers, unitNoun } = competition.entry;
  const isPubg = competition.extraFields.some((field) => field.key === 'inGameId');
  const isPitch = competition.extraFields.some((field) => field.key === 'startupName');
  const unit = unitNoun[0]?.toUpperCase() + unitNoun.slice(1);

  set(errors, 'team.teamName', required(team.teamName, `${unit} name`, 60));

  const size = team.members.length + 1;
  if (size < minMembers || size > maxMembers) {
    errors['team.size'] =
      minMembers === maxMembers
        ? `A ${unitNoun} must have exactly ${maxMembers} members, including you.`
        : `A ${unitNoun} must have ${minMembers}–${maxMembers} members, including you.`;
  }

  if (isPubg) {
    set(
      errors,
      'team.captainInGameId',
      required(team.captainInGameId, 'Your in-game name / ID', 40),
    );
  }
  if (isPitch) {
    set(errors, 'team.startupName', required(team.startupName, 'Startup or idea name', 80));
    set(
      errors,
      'team.startupDescription',
      required(team.startupDescription, 'Short description', MAX_LONG_TEXT),
    );
  }

  team.members.forEach((member, index) => {
    const base = `team.members.${index}`;
    const label = `Member ${index + 2}`;
    set(errors, `${base}.name`, required(member.name, `${label} name`));
    set(errors, `${base}.phone`, validatePhoneField(member.phone, `${label} WhatsApp number`));
    set(errors, `${base}.university`, required(member.university, `${label} university`));
    if (isPubg) {
      set(errors, `${base}.inGameId`, required(member.inGameId, `${label} in-game name / ID`, 40));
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

/** Step 6: manual payment evidence. */
export function validatePayment(
  transactionId: string,
  screenshot: FileMeta | null,
  settings: PaymentSettings['evidence'],
): FieldErrors {
  const errors: FieldErrors = {};
  const id = transactionId.trim();
  if (!id) {
    errors['payment.transactionId'] = 'Transaction ID is required.';
  } else if (!/^[A-Za-z0-9][A-Za-z0-9-]{5,39}$/.test(id)) {
    errors['payment.transactionId'] = 'Use 6–40 letters, numbers or hyphens.';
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

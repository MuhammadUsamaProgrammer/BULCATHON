import type { Affiliation, Competition, CompetitionId, EventContent } from '../types';
import { normalizeCnic } from './cnic';
import { applyDjNightRules } from './djTickets';
import type {
  FileMeta,
  IndividualExtras,
  ParticipantDetails,
  RegistrationMode,
  RegistrationRequest,
  SenderAccountDetails,
  TeamInput,
  TeamMemberInput,
} from './types';
import {
  type FieldErrors,
  participantFieldsFor,
  validateExtras,
  validateParticipant,
  validatePayment,
  validatePitchFiles,
  validateTeam,
} from './validation';

/** The wizard's working state. Files are held separately by the UI. */
export interface RegistrationDraft {
  mode: RegistrationMode | null;
  affiliation: Affiliation | null;
  competitionId: CompetitionId | null;
  participant: ParticipantDetails;
  team: TeamInput;
  extras: IndividualExtras;
  socialAddOn: boolean;
  sender: SenderAccountDetails;
  /** Code applied at the fee summary (validated by the service). */
  couponCode: string | null;
}

export const BULC_UNIVERSITY_NAME = 'Bahria University Lahore Campus';

export function emptyParticipant(): ParticipantDetails {
  return {
    fullName: '',
    email: '',
    phone: '',
    university: '',
    department: '',
    semester: '',
    enrollmentNumber: '',
    cnic: '',
  };
}

export function emptySender(): SenderAccountDetails {
  return { senderName: '', transactionId: '' };
}

export function emptyMember(affiliation: Affiliation = 'bulc'): TeamMemberInput {
  return {
    name: '',
    email: '',
    phone: '',
    university: affiliation === 'bulc' ? BULC_UNIVERSITY_NAME : '',
    affiliation,
    inGameId: '',
    cnic: '',
  };
}

export function emptyTeam(): TeamInput {
  return {
    teamName: '',
    members: [],
    captainInGameId: '',
    startupName: '',
    startupDescription: '',
    prototypeLink: '',
  };
}

export function emptyDraft(): RegistrationDraft {
  return {
    mode: null,
    affiliation: null,
    competitionId: null,
    participant: emptyParticipant(),
    team: emptyTeam(),
    extras: { gamingHandle: '', munExperience: '', munPortfolioPreference: '' },
    socialAddOn: false,
    sender: emptySender(),
    couponCode: null,
  };
}

function hasField(
  competition: Competition,
  key: Competition['extraFields'][number]['key'],
): boolean {
  return competition.extraFields.some((field) => field.key === key);
}

const trim = (value: string) => value.trim();
/** Normalized CNIC digits, or the trimmed input when invalid (validation reports it). */
const cnicValue = (value: string) => normalizeCnic(value) ?? value.trim();

/** Demo mode applies until live registration is approved. */
export function isDemoRegistration(content: EventContent): boolean {
  return !content.registration.liveRegistrationEnabled;
}

/**
 * Team university rule (owner decision, 12 Dec 2026), for every team
 * competition: the team leader's university and fee tier apply to the whole
 * team. Teammates are not asked for either; any values sent for them are
 * replaced. A CNIC is kept only for teams whose leader is from another
 * university, where every member gives their own.
 */
export function inheritLeaderClassification(
  team: TeamInput,
  participant: Pick<ParticipantDetails, 'university'>,
  affiliation: Affiliation,
): TeamInput {
  return {
    ...team,
    members: team.members.map((member) => ({
      ...member,
      university: participant.university,
      affiliation,
      cnic: affiliation === 'outsider' ? member.cnic : '',
    })),
  };
}

/**
 * Builds the request to submit from the draft, keeping only fields that apply
 * to the chosen mode, affiliation and competition. Hidden or stale values from
 * earlier choices are never sent.
 */
export function buildRegistrationRequest(
  content: EventContent,
  draft: RegistrationDraft,
  files: { screenshot: FileMeta; pitchDeck: FileMeta | null; productVisuals: FileMeta[] },
  acknowledgedQuote: RegistrationRequest['acknowledgedQuote'],
): RegistrationRequest {
  if (!draft.mode || !draft.affiliation) {
    throw new Error('Mode and affiliation are required to build a request.');
  }
  const isSocial = draft.mode === 'social_only';
  const competition = isSocial
    ? undefined
    : content.competitions.find((candidate) => candidate.id === draft.competitionId);

  const fields = participantFieldsFor(draft.mode, draft.affiliation);
  const participant: ParticipantDetails = {
    fullName: trim(draft.participant.fullName),
    email: trim(draft.participant.email),
    phone: trim(draft.participant.phone),
    university:
      fields.university === 'fixed' ? BULC_UNIVERSITY_NAME : trim(draft.participant.university),
    department: fields.studyDetails ? trim(draft.participant.department) : '',
    semester: fields.studyDetails ? trim(draft.participant.semester) : '',
    enrollmentNumber: fields.enrollmentNumber ? trim(draft.participant.enrollmentNumber) : '',
    cnic: fields.cnic ? cnicValue(draft.participant.cnic) : '',
  };

  let team: TeamInput | null = null;
  let pitch: RegistrationRequest['pitch'] = null;
  if (competition?.entry.kind === 'team') {
    const has = (key: Parameters<typeof hasField>[1]) => hasField(competition, key);
    team = {
      teamName: has('teamName') ? trim(draft.team.teamName) : '',
      members: draft.team.members.map((member) => ({
        name: trim(member.name),
        email: trim(member.email),
        phone: trim(member.phone),
        // Inherited from the team leader (see inheritLeaderClassification).
        university: participant.university,
        affiliation: draft.affiliation as Affiliation,
        inGameId: has('inGameId') ? trim(member.inGameId) : '',
        cnic: draft.affiliation === 'outsider' ? cnicValue(member.cnic) : '',
        // The leader's per-person choice; applyDjNightRules decides the final value.
        djNight: member.djNight === true,
      })),
      captainInGameId: has('inGameId') ? trim(draft.team.captainInGameId) : '',
      startupName: has('startupName') ? trim(draft.team.startupName) : '',
      startupDescription: has('startupDescription') ? trim(draft.team.startupDescription) : '',
      prototypeLink: has('prototypeLink') ? trim(draft.team.prototypeLink) : '',
    };
    if (has('pitchDeck') && files.pitchDeck) {
      pitch = {
        deck: files.pitchDeck,
        visuals: has('productVisuals') ? files.productVisuals : [],
      };
    }
  }

  const extras: Partial<IndividualExtras> = {};
  if (competition?.entry.kind === 'individual') {
    for (const key of ['gamingHandle', 'munExperience', 'munPortfolioPreference'] as const) {
      const value = trim(draft.extras[key]);
      if (hasField(competition, key) && value) extras[key] = value;
    }
  }

  return {
    mode: draft.mode,
    affiliation: draft.affiliation,
    competitionId: competition?.id ?? null,
    participant,
    team: applyDjNightRules(
      content,
      { mode: draft.mode, affiliation: draft.affiliation, competitionId: competition?.id ?? null },
      team,
    ),
    pitch,
    extras,
    socialAddOn: !isSocial && draft.socialAddOn,
    payment: {
      sender: {
        senderName: trim(draft.sender.senderName),
        transactionId: trim(draft.sender.transactionId),
      },
      screenshot: files.screenshot,
    },
    couponCode: draft.couponCode,
    acknowledgedQuote,
  };
}

export interface RequestValidation {
  fieldErrors: FieldErrors;
  /** Structural problems, e.g. fields that do not belong to the chosen options. */
  problems: string[];
}

/**
 * Full validation of a submitted request, as a trusted server would run it.
 * Rejects incompatible fields instead of silently ignoring them.
 */
export function validateRegistrationRequest(
  content: EventContent,
  request: RegistrationRequest,
): RequestValidation {
  const problems: string[] = [];
  const options = { demo: isDemoRegistration(content) };
  let fieldErrors: FieldErrors = {
    ...validateParticipant(request.mode, request.affiliation, request.participant, options),
    ...validatePayment(
      request.payment.sender,
      request.payment.screenshot,
      content.payment.evidence,
    ),
  };

  const fields = participantFieldsFor(request.mode, request.affiliation);
  if (!fields.cnic && request.participant.cnic) {
    problems.push('A CNIC is asked only from students of other universities.');
  }
  if (!fields.enrollmentNumber && request.participant.enrollmentNumber) {
    problems.push('Enrollment numbers apply only to BULC students.');
  }
  if (!fields.studyDetails && (request.participant.department || request.participant.semester)) {
    problems.push('A DJ Night ticket does not need department or semester details.');
  }

  if (request.mode === 'social_only') {
    if (
      request.competitionId ||
      request.team ||
      request.pitch ||
      request.socialAddOn ||
      Object.keys(request.extras).length
    ) {
      problems.push('A DJ Night ticket cannot include competition details.');
    }
    return { fieldErrors, problems };
  }

  const competition = content.competitions.find(
    (candidate) => candidate.id === request.competitionId,
  );
  if (!competition || !competition.visible) {
    problems.push('Choose a valid competition.');
    return { fieldErrors, problems };
  }

  if (competition.entry.kind === 'team') {
    if (!request.team) {
      problems.push('Team details are required for this competition.');
    } else {
      fieldErrors = {
        ...fieldErrors,
        ...validateTeam(competition, request.participant, request.team, options),
      };
    }
    if (hasField(competition, 'pitchDeck')) {
      fieldErrors = {
        ...fieldErrors,
        ...validatePitchFiles(
          request.pitch?.deck ?? null,
          request.pitch?.visuals ?? [],
          content.registration.uploads,
        ),
      };
    } else if (request.pitch) {
      problems.push('File uploads do not apply to this competition.');
    }
    if (Object.keys(request.extras).length) {
      problems.push('Individual details do not apply to team competitions.');
    }
  } else {
    if (request.team) problems.push('Team details do not apply to individual competitions.');
    if (request.pitch) problems.push('File uploads do not apply to this competition.');
    const allowed = new Set(competition.extraFields.map((field) => field.key as string));
    if (Object.keys(request.extras).some((key) => !allowed.has(key))) {
      problems.push('Some details do not apply to this competition.');
    }
    fieldErrors = { ...fieldErrors, ...validateExtras(competition, request.extras) };
  }

  return { fieldErrors, problems };
}

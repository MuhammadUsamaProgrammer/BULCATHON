import type { Affiliation, Competition, CompetitionId, EventContent } from '../types';
import type {
  FileMeta,
  IndividualExtras,
  ParticipantDetails,
  RegistrationMode,
  RegistrationRequest,
  TeamInput,
  TeamMemberInput,
} from './types';
import {
  type FieldErrors,
  validateExtras,
  validateImageFile,
  validateParticipant,
  validatePayment,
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
  transactionId: string;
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
  };
}

export function emptyMember(affiliation: Affiliation = 'bulc'): TeamMemberInput {
  return {
    name: '',
    email: '',
    phone: '',
    university: affiliation === 'bulc' ? BULC_UNIVERSITY_NAME : '',
    affiliation,
    inGameId: '',
  };
}

export function emptyTeam(): TeamInput {
  return {
    teamName: '',
    members: [],
    captainInGameId: '',
    startupName: '',
    startupDescription: '',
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
    transactionId: '',
  };
}

function hasField(competition: Competition, key: string): boolean {
  return competition.extraFields.some((field) => field.key === key);
}

const trim = (value: string) => value.trim();

/**
 * Builds the request to submit from the draft, keeping only fields that apply
 * to the chosen mode, affiliation and competition. Hidden or stale values from
 * earlier choices are never sent.
 */
export function buildRegistrationRequest(
  content: EventContent,
  draft: RegistrationDraft,
  files: { studentId: FileMeta | null; screenshot: FileMeta },
  acknowledgedQuote: RegistrationRequest['acknowledgedQuote'],
): RegistrationRequest {
  if (!draft.mode || !draft.affiliation) {
    throw new Error('Mode and affiliation are required to build a request.');
  }
  const isSocial = draft.mode === 'social_only';
  const competition = isSocial
    ? undefined
    : content.competitions.find((candidate) => candidate.id === draft.competitionId);

  const participant: ParticipantDetails = {
    fullName: trim(draft.participant.fullName),
    email: trim(draft.participant.email),
    phone: trim(draft.participant.phone),
    university: trim(draft.participant.university),
    department: trim(draft.participant.department),
    semester: trim(draft.participant.semester),
    enrollmentNumber: draft.affiliation === 'bulc' ? trim(draft.participant.enrollmentNumber) : '',
  };

  let team: TeamInput | null = null;
  if (competition?.entry.kind === 'team') {
    const pubg = hasField(competition, 'inGameId');
    const pitch = hasField(competition, 'startupName');
    team = {
      teamName: trim(draft.team.teamName),
      members: draft.team.members.map((member) => ({
        name: trim(member.name),
        email: trim(member.email),
        phone: trim(member.phone),
        university: trim(member.university),
        affiliation: member.affiliation,
        inGameId: pubg ? trim(member.inGameId) : '',
      })),
      captainInGameId: pubg ? trim(draft.team.captainInGameId) : '',
      startupName: pitch ? trim(draft.team.startupName) : '',
      startupDescription: pitch ? trim(draft.team.startupDescription) : '',
    };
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
    studentIdFile: draft.affiliation === 'outsider' ? files.studentId : null,
    team,
    extras,
    socialAddOn: !isSocial && draft.socialAddOn,
    payment: { transactionId: trim(draft.transactionId), screenshot: files.screenshot },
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
  let fieldErrors: FieldErrors = {
    ...validateParticipant(request.affiliation, request.participant),
    ...validatePayment(
      request.payment.transactionId,
      request.payment.screenshot,
      content.payment.evidence,
    ),
  };

  if (request.affiliation === 'bulc' && request.studentIdFile) {
    problems.push('Student ID uploads apply only to students from other universities.');
  }
  if (request.affiliation === 'outsider') {
    if (request.participant.enrollmentNumber) {
      problems.push('Enrollment numbers apply only to BULC students.');
    }
    const idError = validateImageFile(
      request.studentIdFile,
      content.payment.evidence,
      'Student ID card',
      false,
    );
    if (idError) fieldErrors['participant.studentIdFile'] = idError;
  }

  if (request.mode === 'social_only') {
    if (
      request.competitionId ||
      request.team ||
      request.socialAddOn ||
      Object.keys(request.extras).length
    ) {
      problems.push('A social-only ticket cannot include competition details.');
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
        ...validateTeam(competition, request.participant, request.team),
      };
    }
    if (Object.keys(request.extras).length) {
      problems.push('Individual details do not apply to team competitions.');
    }
  } else {
    if (request.team) problems.push('Team details do not apply to individual competitions.');
    const allowed = new Set(competition.extraFields.map((field) => field.key as string));
    if (Object.keys(request.extras).some((key) => !allowed.has(key))) {
      problems.push('Some details do not apply to this competition.');
    }
    fieldErrors = { ...fieldErrors, ...validateExtras(competition, request.extras) };
  }

  return { fieldErrors, problems };
}

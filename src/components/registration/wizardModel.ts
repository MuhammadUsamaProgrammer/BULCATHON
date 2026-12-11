import { quoteRegistration, socialAddOnOffer } from '@/domain/registration/fees';
import {
  BULC_UNIVERSITY_NAME,
  emptyDraft,
  emptyMember,
  emptyTeam,
  type RegistrationDraft,
} from '@/domain/registration/request';
import type {
  FileMeta,
  IndividualExtras,
  ParticipantDetails,
  TeamInput,
  TeamMemberInput,
} from '@/domain/registration/types';
import {
  type FieldErrors,
  validateExtras,
  validateImageFile,
  validateParticipant,
  validateTeam,
} from '@/domain/registration/validation';
import {
  getCompetitionRegistrationStatus,
  getGlobalRegistrationStatus,
} from '@/domain/registrationStatus';
import type { Affiliation, Competition, CompetitionId, EventContent } from '@/domain/types';

export type StepId =
  'type' | 'personal' | 'competition' | 'social' | 'summary' | 'payment' | 'confirmation';

export const STEPS: { id: StepId; title: string }[] = [
  { id: 'type', title: 'Participant type' },
  { id: 'personal', title: 'Personal details' },
  { id: 'competition', title: 'Competition' },
  { id: 'social', title: 'DJ Night ticket' },
  { id: 'summary', title: 'Fee summary' },
  { id: 'payment', title: 'Payment' },
  { id: 'confirmation', title: 'Confirmation' },
];

/** Social-only registrations skip the competition step. */
export function isStepSkipped(step: StepId, draft: RegistrationDraft): boolean {
  return step === 'competition' && draft.mode === 'social_only';
}

export function nextStep(step: StepId, draft: RegistrationDraft): StepId {
  const index = STEPS.findIndex((candidate) => candidate.id === step);
  const next = STEPS.slice(index + 1).find((candidate) => !isStepSkipped(candidate.id, draft));
  return next?.id ?? step;
}

export function previousStep(step: StepId, draft: RegistrationDraft): StepId {
  const index = STEPS.findIndex((candidate) => candidate.id === step);
  const previous = STEPS.slice(0, index)
    .reverse()
    .find((candidate) => !isStepSkipped(candidate.id, draft));
  return previous?.id ?? step;
}

export type EntryChoice = 'bulc' | 'outsider' | 'social';

export function entryChoiceOf(draft: RegistrationDraft): EntryChoice | null {
  if (draft.mode === 'social_only') return 'social';
  if (draft.mode === 'competition') return draft.affiliation;
  return null;
}

export type DraftAction =
  | { type: 'setEntry'; entry: EntryChoice; preselectedCompetitionId: CompetitionId | null }
  | { type: 'setSocialAffiliation'; affiliation: Affiliation }
  | { type: 'setParticipant'; field: keyof ParticipantDetails; value: string }
  | { type: 'setCompetition'; competition: Competition }
  | {
      type: 'setTeamField';
      field: 'teamName' | 'captainInGameId' | 'startupName' | 'startupDescription';
      value: string;
    }
  | { type: 'setTeamSize'; size: number }
  | {
      type: 'setMember';
      index: number;
      field: keyof Omit<TeamMemberInput, 'affiliation'>;
      value: string;
    }
  | { type: 'setMemberAffiliation'; index: number; affiliation: Affiliation }
  | { type: 'setExtra'; key: keyof IndividualExtras; value: string }
  | { type: 'setSocialAddOn'; value: boolean }
  | { type: 'setTransactionId'; value: string }
  | { type: 'fillSample' };

export interface DraftUpdate {
  draft: RegistrationDraft;
  /** Explains values that were cleared, shown to the user. */
  notice: string | null;
}

function hasTeamData(team: TeamInput): boolean {
  return Boolean(
    team.teamName ||
    team.startupName ||
    team.startupDescription ||
    team.captainInGameId ||
    team.members.some((member) => member.name || member.email || member.phone),
  );
}

function hasExtras(extras: IndividualExtras): boolean {
  return Object.values(extras).some(Boolean);
}

function withAffiliation(draft: RegistrationDraft, affiliation: Affiliation): DraftUpdate {
  if (draft.affiliation === affiliation) return { draft, notice: null };
  const { participant } = draft;
  const university =
    affiliation === 'bulc'
      ? BULC_UNIVERSITY_NAME
      : participant.university === BULC_UNIVERSITY_NAME
        ? ''
        : participant.university;
  const changed = draft.affiliation !== null;
  return {
    draft: {
      ...draft,
      affiliation,
      socialAddOn: false,
      participant: {
        ...participant,
        university,
        enrollmentNumber: affiliation === 'bulc' ? participant.enrollmentNumber : '',
      },
    },
    notice: changed
      ? 'Your fee, DJ Night ticket and ID fields were updated for your new selection.'
      : null,
  };
}

function initialTeamFor(competition: Competition, affiliation: Affiliation | null): TeamInput {
  if (competition.entry.kind !== 'team') return emptyTeam();
  const { minMembers, maxMembers } = competition.entry;
  // Fixed-size squads start with every seat; flexible teams start with the captain only.
  const others = minMembers === maxMembers ? maxMembers - 1 : minMembers - 1;
  return {
    ...emptyTeam(),
    members: Array.from({ length: others }, () => emptyMember(affiliation ?? 'bulc')),
  };
}

/**
 * Applies a wizard change, clearing values that no longer apply and
 * explaining what was cleared. Values that are kept but not applicable are
 * also stripped again when the request is built.
 */
export function updateDraft(
  content: EventContent,
  draft: RegistrationDraft,
  action: DraftAction,
): DraftUpdate {
  switch (action.type) {
    case 'setEntry': {
      if (action.entry === 'social') {
        const hadCompetitionData =
          draft.competitionId !== null || hasTeamData(draft.team) || hasExtras(draft.extras);
        return {
          draft: {
            ...draft,
            mode: 'social_only',
            competitionId: null,
            team: emptyTeam(),
            extras: emptyDraft().extras,
            socialAddOn: false,
          },
          notice:
            hadCompetitionData && draft.mode === 'competition'
              ? 'Competition details were cleared because a social-only ticket does not include a competition.'
              : null,
        };
      }
      const base: RegistrationDraft = {
        ...draft,
        mode: 'competition',
        competitionId: draft.competitionId ?? action.preselectedCompetitionId,
      };
      const update = withAffiliation(base, action.entry);
      if (!draft.competitionId && update.draft.competitionId) {
        const competition = content.competitions.find((c) => c.id === update.draft.competitionId);
        if (competition) {
          update.draft = { ...update.draft, team: initialTeamFor(competition, action.entry) };
        }
      }
      return update;
    }

    case 'setSocialAffiliation':
      return withAffiliation(draft, action.affiliation);

    case 'setParticipant':
      return {
        draft: { ...draft, participant: { ...draft.participant, [action.field]: action.value } },
        notice: null,
      };

    case 'setCompetition': {
      if (draft.competitionId === action.competition.id) return { draft, notice: null };
      const previous = content.competitions.find((c) => c.id === draft.competitionId);
      const formatChanged =
        previous !== undefined &&
        (previous.entry.kind !== action.competition.entry.kind ||
          (action.competition.entry.kind === 'team' && previous.id !== action.competition.id));
      const clearsData = formatChanged && (hasTeamData(draft.team) || hasExtras(draft.extras));
      const offer = draft.affiliation
        ? socialAddOnOffer(content, {
            mode: 'competition',
            affiliation: draft.affiliation,
            competitionId: action.competition.id,
          })
        : 'not_applicable';
      return {
        draft: {
          ...draft,
          competitionId: action.competition.id,
          team:
            formatChanged || action.competition.entry.kind === 'team'
              ? initialTeamFor(action.competition, draft.affiliation)
              : draft.team,
          extras: formatChanged ? emptyDraft().extras : draft.extras,
          socialAddOn: offer === 'offer' ? draft.socialAddOn : false,
        },
        notice: clearsData
          ? 'Team and competition-specific details were cleared because the format changed.'
          : null,
      };
    }

    case 'setTeamField':
      return {
        draft: { ...draft, team: { ...draft.team, [action.field]: action.value } },
        notice: null,
      };

    case 'setTeamSize': {
      const others = Math.max(0, action.size - 1);
      const members = draft.team.members.slice(0, others);
      while (members.length < others) members.push(emptyMember(draft.affiliation ?? 'bulc'));
      return { draft: { ...draft, team: { ...draft.team, members } }, notice: null };
    }

    case 'setMember':
      return {
        draft: {
          ...draft,
          team: {
            ...draft.team,
            members: draft.team.members.map((member, index) =>
              index === action.index ? { ...member, [action.field]: action.value } : member,
            ),
          },
        },
        notice: null,
      };

    case 'setMemberAffiliation':
      return {
        draft: {
          ...draft,
          team: {
            ...draft.team,
            members: draft.team.members.map((member, index) => {
              if (index !== action.index || member.affiliation === action.affiliation)
                return member;
              const university =
                action.affiliation === 'bulc'
                  ? BULC_UNIVERSITY_NAME
                  : member.university === BULC_UNIVERSITY_NAME
                    ? ''
                    : member.university;
              return { ...member, affiliation: action.affiliation, university };
            }),
          },
        },
        notice: null,
      };

    case 'setExtra':
      return {
        draft: { ...draft, extras: { ...draft.extras, [action.key]: action.value } },
        notice: null,
      };

    case 'setSocialAddOn':
      return { draft: { ...draft, socialAddOn: action.value }, notice: null };

    case 'setTransactionId':
      return { draft: { ...draft, transactionId: action.value }, notice: null };

    case 'fillSample': {
      const suffix = String(Math.floor(Math.random() * 900) + 100);
      const outsider = draft.affiliation === 'outsider';
      return {
        draft: {
          ...draft,
          participant: {
            fullName: `Demo Participant ${suffix}`,
            email: `demo.user${suffix}@example.com`,
            phone: `0300 0000${suffix}`,
            university: outsider ? 'Demo University of Technology' : BULC_UNIVERSITY_NAME,
            department: 'Computer Science',
            semester: '5',
            enrollmentNumber: outsider ? '' : `03-DEMO-${suffix}`,
          },
        },
        notice: null,
      };
    }
  }
}

export interface StepContext {
  content: EventContent;
  draft: RegistrationDraft;
  studentIdFile: FileMeta | null;
  remainingSeats: (id: CompetitionId) => number | null | undefined;
  now?: Date;
}

/** Synchronous validation for leaving a step. */
export function validateStep(step: StepId, context: StepContext): FieldErrors {
  const { content, draft } = context;
  switch (step) {
    case 'type': {
      const errors: FieldErrors = {};
      if (!draft.mode) errors.entry = 'Choose how you are attending.';
      else if (!draft.affiliation) errors.affiliation = 'Choose whether you are a BULC student.';
      const global = getGlobalRegistrationStatus(content, context.now);
      if (!global.open) errors.entry = global.message;
      return errors;
    }
    case 'personal': {
      if (!draft.affiliation) return { entry: 'Choose how you are attending first.' };
      const errors = validateParticipant(draft.affiliation, draft.participant);
      if (draft.affiliation === 'outsider') {
        const fileError = validateImageFile(
          context.studentIdFile,
          content.payment.evidence,
          'Student ID card',
          false,
        );
        if (fileError) errors['participant.studentIdFile'] = fileError;
      }
      return errors;
    }
    case 'competition': {
      const competition = content.competitions.find(
        (c) => c.id === draft.competitionId && c.visible,
      );
      if (!competition) return { competitionId: 'Choose a competition.' };
      const status = getCompetitionRegistrationStatus(
        content,
        competition,
        context.remainingSeats(competition.id),
        context.now,
      );
      if (!status.open) return { competitionId: status.message };
      const errors =
        competition.entry.kind === 'team'
          ? validateTeam(competition, draft.participant, draft.team)
          : validateExtras(competition, draft.extras);
      if (
        Object.keys(errors).length === 0 &&
        competition.entry.kind === 'team' &&
        draft.affiliation
      ) {
        const quote = quoteRegistration(content, {
          mode: 'competition',
          affiliation: draft.affiliation,
          competitionId: competition.id,
          socialAddOn: false,
          memberAffiliations: draft.team.members.map((member) => member.affiliation),
        });
        if (!quote.ok) errors.quote = quote.message;
      }
      return errors;
    }
    case 'social':
    case 'summary': {
      if (!draft.mode || !draft.affiliation)
        return { entry: 'Choose how you are attending first.' };
      const quote = quoteRegistration(content, {
        mode: draft.mode,
        affiliation: draft.affiliation,
        competitionId: draft.competitionId,
        socialAddOn: draft.socialAddOn,
        memberAffiliations: draft.team.members.map((member) => member.affiliation),
      });
      return quote.ok ? {} : { quote: quote.message };
    }
    default:
      return {};
  }
}

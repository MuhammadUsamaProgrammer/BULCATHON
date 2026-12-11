import { syntheticCnic } from '@/domain/registration/cnic';
import { quoteRegistration, socialAddOnOffer } from '@/domain/registration/fees';
import {
  BULC_UNIVERSITY_NAME,
  emptyDraft,
  emptyMember,
  emptyTeam,
  isDemoRegistration,
  type RegistrationDraft,
} from '@/domain/registration/request';
import type {
  FileMeta,
  IndividualExtras,
  ParticipantDetails,
  RegistrationMode,
  SenderAccountDetails,
  TeamInput,
  TeamMemberInput,
} from '@/domain/registration/types';
import {
  type FieldErrors,
  validateExtras,
  validateParticipant,
  validatePitchFiles,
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

/** A DJ Night ticket on its own skips the competition and add-on steps. */
export function isStepSkipped(step: StepId, draft: RegistrationDraft): boolean {
  return (step === 'competition' || step === 'social') && draft.mode === 'social_only';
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

export type DraftAction =
  | { type: 'setIntent'; intent: RegistrationMode; preselectedCompetitionId: CompetitionId | null }
  | { type: 'setAffiliation'; affiliation: Affiliation }
  | { type: 'setParticipant'; field: keyof ParticipantDetails; value: string }
  | { type: 'setCompetition'; competition: Competition }
  | {
      type: 'setTeamField';
      field:
        'teamName' | 'captainInGameId' | 'startupName' | 'startupDescription' | 'prototypeLink';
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
  | { type: 'setSender'; field: keyof SenderAccountDetails; value: string }
  | { type: 'fillSample' }
  | { type: 'fillSampleSender'; amount: number };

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
    team.prototypeLink ||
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
        cnic: affiliation === 'outsider' ? participant.cnic : '',
      },
    },
    notice: changed
      ? 'Your fee, DJ Night ticket and ID fields were updated for your new selection.'
      : null,
  };
}

/**
 * The wizard's starting draft. Intent defaults to a competition entry unless
 * the visitor came for a DJ Night ticket; a competition chosen on its page is
 * preselected.
 */
export function initialDraftFor(
  content: EventContent,
  options: { preselectedCompetitionId: CompetitionId | null; preselectDjNight: boolean },
): RegistrationDraft {
  if (options.preselectDjNight) return { ...emptyDraft(), mode: 'social_only' };
  const competition = content.competitions.find(
    (candidate) => candidate.id === options.preselectedCompetitionId,
  );
  return {
    ...emptyDraft(),
    mode: 'competition',
    competitionId: competition?.id ?? null,
    team: competition ? initialTeamFor(competition, null) : emptyTeam(),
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
    case 'setIntent': {
      if (draft.mode === action.intent) return { draft, notice: null };
      if (action.intent === 'social_only') {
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
              ? 'Competition details were cleared because a DJ Night ticket on its own does not include a competition.'
              : null,
        };
      }
      const competition = content.competitions.find(
        (candidate) => candidate.id === action.preselectedCompetitionId,
      );
      return {
        draft: {
          ...draft,
          mode: 'competition',
          competitionId: competition?.id ?? null,
          team: competition ? initialTeamFor(competition, draft.affiliation) : emptyTeam(),
        },
        notice: null,
      };
    }

    case 'setAffiliation': {
      const update = withAffiliation(draft, action.affiliation);
      const competition = content.competitions.find((c) => c.id === draft.competitionId);
      // Untouched teammate rows follow the captain's tier by default.
      if (competition && !hasTeamData(draft.team)) {
        update.draft = {
          ...update.draft,
          team: initialTeamFor(competition, action.affiliation),
        };
      }
      return update;
    }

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
              return {
                ...member,
                affiliation: action.affiliation,
                university,
                cnic: action.affiliation === 'outsider' ? member.cnic : '',
              };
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

    case 'setSender':
      return {
        draft: { ...draft, sender: { ...draft.sender, [action.field]: action.value } },
        notice: null,
      };

    case 'fillSampleSender': {
      const digits = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b % 10).join('');
      return {
        draft: {
          ...draft,
          sender: {
            senderName: draft.participant.fullName.trim() || 'Demo Sender',
            transactionId: `DEMO-${digits}`,
            paidAmount: String(action.amount),
          },
        },
        notice: null,
      };
    }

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
            cnic: outsider ? syntheticCnic() : '',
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
  pitchFiles: { deck: FileMeta | null; visuals: FileMeta[] };
  remainingSeats: (id: CompetitionId) => number | null | undefined;
  now?: Date;
}

/** Synchronous validation for leaving a step. */
export function validateStep(step: StepId, context: StepContext): FieldErrors {
  const { content, draft } = context;
  switch (step) {
    case 'type': {
      const errors: FieldErrors = {};
      if (!draft.mode) errors.intent = 'Choose what you are registering for.';
      if (!draft.affiliation) errors.affiliation = 'Choose where you study.';
      const global = getGlobalRegistrationStatus(content, context.now);
      if (!global.open) errors.intent = global.message;
      return errors;
    }
    case 'personal': {
      if (!draft.mode || !draft.affiliation) {
        return { intent: 'Choose what you are registering for first.' };
      }
      return validateParticipant(draft.mode, draft.affiliation, draft.participant, {
        demo: isDemoRegistration(content),
      });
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
          ? validateTeam(competition, draft.participant, draft.team, {
              demo: isDemoRegistration(content),
            })
          : validateExtras(competition, draft.extras);
      if (competition.extraFields.some((field) => field.key === 'pitchDeck')) {
        Object.assign(
          errors,
          validatePitchFiles(
            context.pitchFiles.deck,
            context.pitchFiles.visuals,
            content.registration.uploads,
          ),
        );
      }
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
        return { intent: 'Choose what you are registering for first.' };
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

import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { normalizeCnic } from '@/domain/registration/cnic';
import {
  BULC_UNIVERSITY_NAME,
  emptyDraft,
  type RegistrationDraft,
} from '@/domain/registration/request';
import type { Competition, CompetitionId } from '@/domain/types';
import type { pdf } from '@/tests/registrationFactory';
import { participant, SYNTHETIC_CNIC } from '@/tests/registrationFactory';
import {
  initialDraftFor,
  isStepSkipped,
  nextStep,
  previousStep,
  updateDraft,
  validateStep,
  type DraftAction,
} from './wizardModel';

const competition = (id: CompetitionId) =>
  eventContent.competitions.find((c) => c.id === id) as Competition;

function apply(draft: RegistrationDraft, ...actions: DraftAction[]) {
  let current = draft;
  let notice: string | null = null;
  for (const action of actions) {
    const update = updateDraft(eventContent, current, action);
    current = update.draft;
    notice = update.notice ?? notice;
  }
  return { draft: current, notice };
}

const start = (preselectedCompetitionId: CompetitionId | null = null) =>
  initialDraftFor(eventContent, { preselectedCompetitionId, preselectDjNight: false });

describe('wizard step flow', () => {
  it('skips the competition and add-on steps for a DJ Night ticket only', () => {
    const dj = initialDraftFor(eventContent, {
      preselectedCompetitionId: null,
      preselectDjNight: true,
    });
    expect(dj.mode).toBe('social_only');
    expect(isStepSkipped('competition', dj)).toBe(true);
    expect(isStepSkipped('social', dj)).toBe(true);
    expect(nextStep('personal', dj)).toBe('summary');
    expect(previousStep('summary', dj)).toBe('personal');
    const competitor = start();
    expect(nextStep('personal', competitor)).toBe('competition');
    expect(nextStep('competition', competitor)).toBe('social');
  });
});

describe('updateDraft', () => {
  it('starts with a competition entry and the deep-linked competition, then asks for the tier', () => {
    const draft = start('mun');
    expect(draft).toMatchObject({ mode: 'competition', affiliation: null, competitionId: 'mun' });
    const { draft: bulc } = apply(draft, { type: 'setAffiliation', affiliation: 'bulc' });
    expect(bulc.participant.university).toBe(BULC_UNIVERSITY_NAME);
  });

  it('keeps intent and tier as separate choices', () => {
    const { draft } = apply(
      start(),
      { type: 'setAffiliation', affiliation: 'outsider' },
      { type: 'setIntent', intent: 'social_only', preselectedCompetitionId: null },
    );
    expect(draft).toMatchObject({ mode: 'social_only', affiliation: 'outsider' });
  });

  it('clears competition data with a notice when switching to a DJ Night ticket', () => {
    const { draft, notice } = apply(
      start(),
      { type: 'setAffiliation', affiliation: 'bulc' },
      { type: 'setCompetition', competition: competition('launchpad-live') },
      { type: 'setTeamField', field: 'teamName', value: 'Founders' },
      { type: 'setIntent', intent: 'social_only', preselectedCompetitionId: null },
    );
    expect(draft).toMatchObject({ mode: 'social_only', competitionId: null, socialAddOn: false });
    expect(draft.team.teamName).toBe('');
    expect(notice).toMatch(/Competition details were cleared/);
  });

  it('resets tier-specific fields and the add-on when the tier changes', () => {
    const { draft, notice } = apply(
      { ...start('vibe-coding'), participant: participant() },
      { type: 'setAffiliation', affiliation: 'bulc' },
      { type: 'setSocialAddOn', value: true },
      { type: 'setAffiliation', affiliation: 'outsider' },
    );
    expect(draft.socialAddOn).toBe(false);
    expect(draft.participant.enrollmentNumber).toBe('');
    expect(draft.participant.university).toBe('');
    expect(notice).toMatch(/updated for your new selection/);

    const back = apply(
      draft,
      { type: 'setParticipant', field: 'cnic', value: SYNTHETIC_CNIC },
      { type: 'setAffiliation', affiliation: 'bulc' },
    );
    expect(back.draft.participant.cnic).toBe('');
  });

  it('fills synthetic details, with a synthetic CNIC for outsiders', () => {
    const { draft } = apply(
      start(),
      { type: 'setAffiliation', affiliation: 'outsider' },
      { type: 'fillSample' },
    );
    expect(normalizeCnic(draft.participant.cnic)?.startsWith('00000')).toBe(true);
    expect(draft.participant.email).toMatch(/@example\.com$/);
    const sender = apply(draft, { type: 'fillSampleSender' }).draft.sender;
    expect(sender.transactionId).toMatch(/^DEMO-\d{8}$/);
    expect(sender).not.toHaveProperty('paidAmount');
  });

  it('prepares exactly three teammates for PUBG and resets team data when the format changes', () => {
    const begin = apply(start(), { type: 'setAffiliation', affiliation: 'bulc' });
    const pubg = apply(begin.draft, {
      type: 'setCompetition',
      competition: competition('pubg-mobile'),
    });
    expect(pubg.draft.team.members).toHaveLength(3);

    const typed = apply(pubg.draft, { type: 'setMember', index: 0, field: 'name', value: 'Ali' });
    const switched = apply(typed.draft, {
      type: 'setCompetition',
      competition: competition('launchpad-live'),
    });
    expect(switched.draft.team.members).toHaveLength(0);
    expect(switched.notice).toMatch(/format changed/);
  });

  it('resizes Launchpad teams between one and four members, following the captain tier', () => {
    const begin = apply(
      start('launchpad-live'),
      { type: 'setAffiliation', affiliation: 'outsider' },
      { type: 'setTeamSize', size: 4 },
    );
    expect(begin.draft.team.members).toHaveLength(3);
    expect(begin.draft.team.members.every((m) => m.affiliation === 'outsider')).toBe(true);
    expect(apply(begin.draft, { type: 'setTeamSize', size: 1 }).draft.team.members).toHaveLength(0);
  });
});

describe('validateStep', () => {
  const context = (
    draft: RegistrationDraft,
    remaining: number | null = null,
    deck: ReturnType<typeof pdf> | null = null,
  ) => ({
    content: eventContent,
    draft,
    pitchFiles: { deck, visuals: [] },
    remainingSeats: () => remaining,
  });

  it('requires an intent and a tier', () => {
    expect(validateStep('type', context(emptyDraft()))).toEqual({
      intent: expect.any(String),
      affiliation: expect.any(String),
    });
    expect(validateStep('type', context(start()))).toHaveProperty('affiliation');
  });

  it('asks a DJ-only outsider for a synthetic CNIC in the demo', () => {
    const draft: RegistrationDraft = {
      ...emptyDraft(),
      mode: 'social_only',
      affiliation: 'outsider',
      participant: participant({
        university: '',
        department: '',
        semester: '',
        enrollmentNumber: '',
      }),
    };
    expect(validateStep('personal', context(draft))).toHaveProperty('participant.cnic');
    expect(
      validateStep(
        'personal',
        context({ ...draft, participant: { ...draft.participant, cnic: SYNTHETIC_CNIC } }),
      ),
    ).toEqual({});
  });

  it('blocks a closed competition with the neutral message', () => {
    const draft = {
      ...emptyDraft(),
      mode: 'competition' as const,
      affiliation: 'bulc' as const,
      competitionId: 'ctf' as const,
    };
    expect(validateStep('competition', context(draft, 0))).toEqual({
      competitionId: 'Registration for this competition is closed.',
    });
    expect(validateStep('competition', context(draft, 3))).toEqual({});
  });

  it('does not ask for a pitch deck at Launchpad registration', () => {
    const { draft } = apply(
      { ...start('launchpad-live'), participant: participant() },
      { type: 'setAffiliation', affiliation: 'bulc' },
      { type: 'setTeamField', field: 'teamName', value: 'Founders' },
      { type: 'setTeamField', field: 'startupDescription', value: 'Problem, solution, impact.' },
    );
    expect(validateStep('competition', context(draft))).toEqual({});
  });

  it('asks teammates for no university or tier, and for a CNIC only in external teams', () => {
    const team = (affiliation: 'bulc' | 'outsider') =>
      apply(
        { ...start('launchpad-live'), participant: participant() },
        { type: 'setAffiliation', affiliation },
        { type: 'setTeamSize', size: 2 },
        { type: 'setTeamField', field: 'teamName', value: 'Founders' },
        { type: 'setTeamField', field: 'startupDescription', value: 'Desc' },
        { type: 'setMember', index: 0, field: 'name', value: 'Sara' },
        { type: 'setMember', index: 0, field: 'email', value: 'sara@example.com' },
        { type: 'setMember', index: 0, field: 'phone', value: '0321 7654321' },
      ).draft;
    expect(validateStep('competition', context(team('bulc')))).toEqual({});
    expect(Object.keys(validateStep('competition', context(team('outsider'))))).toEqual([
      'team.members.0.cnic',
    ]);
  });
});

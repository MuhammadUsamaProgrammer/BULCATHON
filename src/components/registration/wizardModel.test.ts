import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import {
  BULC_UNIVERSITY_NAME,
  emptyDraft,
  type RegistrationDraft,
} from '@/domain/registration/request';
import type { Competition, CompetitionId } from '@/domain/types';
import { participant } from '@/tests/registrationFactory';
import { nextStep, previousStep, updateDraft, validateStep, type DraftAction } from './wizardModel';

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

describe('wizard step flow', () => {
  it('skips the competition step for social-only registrations', () => {
    const social = { ...emptyDraft(), mode: 'social_only' as const };
    expect(nextStep('personal', social)).toBe('social');
    expect(previousStep('social', social)).toBe('personal');
    const competitor = { ...emptyDraft(), mode: 'competition' as const };
    expect(nextStep('personal', competitor)).toBe('competition');
  });
});

describe('updateDraft', () => {
  it('uses the deep-linked competition but still asks for affiliation', () => {
    const { draft } = apply(emptyDraft(), {
      type: 'setEntry',
      entry: 'bulc',
      preselectedCompetitionId: 'mun',
    });
    expect(draft).toMatchObject({ mode: 'competition', affiliation: 'bulc', competitionId: 'mun' });
    expect(draft.participant.university).toBe(BULC_UNIVERSITY_NAME);
  });

  it('clears competition data with a notice when switching to social-only', () => {
    const { draft, notice } = apply(
      emptyDraft(),
      { type: 'setEntry', entry: 'bulc', preselectedCompetitionId: null },
      { type: 'setCompetition', competition: competition('pubg-mobile') },
      { type: 'setTeamField', field: 'teamName', value: 'Squad' },
      { type: 'setEntry', entry: 'social', preselectedCompetitionId: null },
    );
    expect(draft).toMatchObject({ mode: 'social_only', competitionId: null, socialAddOn: false });
    expect(draft.team.teamName).toBe('');
    expect(notice).toMatch(/Competition details were cleared/);
  });

  it('resets affiliation-specific fields and the add-on when affiliation changes', () => {
    const { draft, notice } = apply(
      { ...emptyDraft(), participant: participant() },
      { type: 'setEntry', entry: 'bulc', preselectedCompetitionId: 'vibe-coding' },
      { type: 'setSocialAddOn', value: true },
      { type: 'setEntry', entry: 'outsider', preselectedCompetitionId: 'vibe-coding' },
    );
    expect(draft.socialAddOn).toBe(false);
    expect(draft.participant.enrollmentNumber).toBe('');
    expect(draft.participant.university).toBe('');
    expect(notice).toMatch(/updated for your new selection/);
  });

  it('prepares exactly three teammates for PUBG and resets team data when the format changes', () => {
    const start = apply(emptyDraft(), {
      type: 'setEntry',
      entry: 'bulc',
      preselectedCompetitionId: null,
    });
    const pubg = apply(start.draft, {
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

  it('resizes Launchpad teams between one and four members', () => {
    const start = apply(
      emptyDraft(),
      { type: 'setEntry', entry: 'outsider', preselectedCompetitionId: 'launchpad-live' },
      { type: 'setTeamSize', size: 4 },
    );
    expect(start.draft.team.members).toHaveLength(3);
    expect(start.draft.team.members.every((m) => m.affiliation === 'outsider')).toBe(true);
    expect(apply(start.draft, { type: 'setTeamSize', size: 1 }).draft.team.members).toHaveLength(0);
  });
});

describe('validateStep', () => {
  const context = (draft: RegistrationDraft, remaining: number | null = null) => ({
    content: eventContent,
    draft,
    studentIdFile: null,
    remainingSeats: () => remaining,
  });

  it('requires a mode and an affiliation', () => {
    expect(validateStep('type', context(emptyDraft()))).toHaveProperty('entry');
    expect(validateStep('type', context({ ...emptyDraft(), mode: 'social_only' }))).toHaveProperty(
      'affiliation',
    );
  });

  it('blocks a sold-out competition', () => {
    const draft = {
      ...emptyDraft(),
      mode: 'competition' as const,
      affiliation: 'bulc' as const,
      competitionId: 'ctf' as const,
    };
    expect(validateStep('competition', context(draft, 0))).toEqual({
      competitionId: 'All seats for this competition have been taken.',
    });
    expect(validateStep('competition', context(draft, 3))).toEqual({});
  });

  it('reports mixed-affiliation teams as an unresolved policy', () => {
    const { draft } = apply(
      { ...emptyDraft(), participant: participant() },
      { type: 'setEntry', entry: 'bulc', preselectedCompetitionId: 'launchpad-live' },
      { type: 'setTeamSize', size: 2 },
      { type: 'setTeamField', field: 'teamName', value: 'Mixed' },
      { type: 'setTeamField', field: 'startupName', value: 'Idea' },
      { type: 'setTeamField', field: 'startupDescription', value: 'Desc' },
      { type: 'setMember', index: 0, field: 'name', value: 'Sara' },
      { type: 'setMember', index: 0, field: 'email', value: 'sara@example.com' },
      { type: 'setMember', index: 0, field: 'phone', value: '0321 7654321' },
      { type: 'setMemberAffiliation', index: 0, affiliation: 'outsider' },
      { type: 'setMember', index: 0, field: 'university', value: 'Another University' },
    );
    expect(validateStep('competition', context(draft))).toEqual({
      quote: expect.stringMatching(/has not been confirmed/),
    });
  });
});

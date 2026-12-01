import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { member, participant, team } from '@/tests/registrationFactory';
import { buildRegistrationRequest, emptyDraft, type RegistrationDraft } from './request';

const files = {
  studentId: { name: 'id.jpg', size: 1000, type: 'image/jpeg' },
  screenshot: { name: 'p.png', size: 1000, type: 'image/png' },
};
const ack = { total: 0, configVersion: 1 };

function draft(overrides: Partial<RegistrationDraft>): RegistrationDraft {
  return {
    ...emptyDraft(),
    mode: 'competition',
    affiliation: 'bulc',
    participant: participant(),
    team: team(3),
    extras: {
      gamingHandle: '  knight99 ',
      munExperience: 'Two conferences',
      munPortfolioPreference: 'Pakistan',
    },
    transactionId: ' DEMO-TXN-1 ',
    ...overrides,
  };
}

describe('buildRegistrationRequest', () => {
  it('never submits hidden values from earlier choices', () => {
    const request = buildRegistrationRequest(
      eventContent,
      draft({ competitionId: 'chess', socialAddOn: true }),
      files,
      ack,
    );
    expect(request.team).toBeNull();
    expect(request.extras).toEqual({ gamingHandle: 'knight99' });
    expect(request.studentIdFile).toBeNull();
    expect(request.payment.transactionId).toBe('DEMO-TXN-1');
  });

  it('drops competition, team, extras and add-on for social-only', () => {
    const request = buildRegistrationRequest(
      eventContent,
      draft({ mode: 'social_only', competitionId: 'pubg-mobile', socialAddOn: true }),
      files,
      ack,
    );
    expect(request).toMatchObject({
      competitionId: null,
      team: null,
      extras: {},
      socialAddOn: false,
    });
  });

  it('keeps only fields relevant to outsiders vs BULC', () => {
    const outsider = buildRegistrationRequest(
      eventContent,
      draft({ affiliation: 'outsider', competitionId: 'ctf' }),
      files,
      ack,
    );
    expect(outsider.participant.enrollmentNumber).toBe('');
    expect(outsider.studentIdFile).toEqual(files.studentId);
    const bulc = buildRegistrationRequest(
      eventContent,
      draft({ competitionId: 'ctf' }),
      files,
      ack,
    );
    expect(bulc.participant.enrollmentNumber).toBe('03-134231-001');
    expect(bulc.studentIdFile).toBeNull();
  });

  it('keeps format-specific team fields only', () => {
    const pubg = buildRegistrationRequest(
      eventContent,
      draft({ competitionId: 'pubg-mobile' }),
      files,
      ack,
    );
    expect(pubg.team).toMatchObject({
      startupName: '',
      startupDescription: '',
      captainInGameId: 'captain1',
    });
    expect(pubg.team?.members.map((m) => m.inGameId)).toEqual(['player2', 'player3', 'player4']);
    expect(pubg.extras).toEqual({});

    const pitch = buildRegistrationRequest(
      eventContent,
      draft({ competitionId: 'launchpad-live', team: team(1, { members: [member(2)] }) }),
      files,
      ack,
    );
    expect(pitch.team).toMatchObject({ captainInGameId: '', startupName: 'Test Startup' });
    expect(pitch.team?.members[0]?.inGameId).toBe('');
  });
});

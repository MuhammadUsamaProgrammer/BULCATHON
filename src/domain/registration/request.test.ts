import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { member, participant, pdf, SYNTHETIC_CNIC, team } from '@/tests/registrationFactory';
import {
  buildRegistrationRequest,
  emptyDraft,
  type RegistrationDraft,
  validateRegistrationRequest,
} from './request';
import type { RegistrationRequest } from './types';

const visual = { name: 'shot.png', size: 1000, type: 'image/png' };
const files = {
  screenshot: { name: 'p.png', size: 1000, type: 'image/png' },
  pitchDeck: pdf(),
  productVisuals: [visual],
};
const ack = { total: 0, configVersion: 1 };

function draft(overrides: Partial<RegistrationDraft>): RegistrationDraft {
  return {
    ...emptyDraft(),
    mode: 'competition',
    affiliation: 'bulc',
    participant: participant({ cnic: SYNTHETIC_CNIC }),
    team: team(3),
    extras: {
      gamingHandle: '  knight99 ',
      munExperience: 'Two conferences',
      munPortfolioPreference: 'Pakistan',
    },
    sender: {
      senderName: ' Demo Holder ',
      transactionId: ' DEMO-TXN-1234 ',
      paidAmount: ' 1,000 ',
    },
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
    expect(request.pitch).toBeNull();
    expect(request.extras).toEqual({ gamingHandle: 'knight99' });
    expect(request.participant.cnic).toBe('');
    expect(request.payment.sender).toEqual({
      senderName: 'Demo Holder',
      transactionId: 'DEMO-TXN-1234',
    });
  });

  it('keeps only contact details and the tier check for a DJ Night ticket', () => {
    const request = buildRegistrationRequest(
      eventContent,
      draft({
        mode: 'social_only',
        affiliation: 'outsider',
        competitionId: 'pubg-mobile',
        socialAddOn: true,
      }),
      files,
      ack,
    );
    expect(request).toMatchObject({
      competitionId: null,
      team: null,
      pitch: null,
      extras: {},
      socialAddOn: false,
    });
    expect(request.participant).toMatchObject({
      department: '',
      semester: '',
      enrollmentNumber: '',
      cnic: '0000012345671',
    });
    const bulc = buildRegistrationRequest(
      eventContent,
      draft({ mode: 'social_only', participant: participant({ university: '' }) }),
      files,
      ack,
    );
    expect(bulc.participant.university).toBe('Bahria University Lahore Campus');
    expect(bulc.participant.enrollmentNumber).toBe('03-134231-001');
  });

  it('asks outsiders for a normalized CNIC and BULC students for an enrollment number', () => {
    const outsider = buildRegistrationRequest(
      eventContent,
      draft({ affiliation: 'outsider', competitionId: 'ctf' }),
      files,
      ack,
    );
    expect(outsider.participant.enrollmentNumber).toBe('');
    expect(outsider.participant.cnic).toBe('0000012345671');
    const bulc = buildRegistrationRequest(
      eventContent,
      draft({ competitionId: 'ctf' }),
      files,
      ack,
    );
    expect(bulc.participant.enrollmentNumber).toBe('03-134231-001');
    expect(bulc.participant.cnic).toBe('');
  });

  it('keeps format-specific team fields only', () => {
    const pubg = buildRegistrationRequest(
      eventContent,
      draft({ competitionId: 'pubg-mobile' }),
      files,
      ack,
    );
    expect(pubg.team).toMatchObject({
      teamName: '',
      startupName: '',
      startupDescription: '',
      prototypeLink: '',
      captainInGameId: 'captain1',
    });
    expect(pubg.team?.members.map((m) => m.inGameId)).toEqual(['player2', 'player3', 'player4']);
    expect(pubg.pitch).toBeNull();
    expect(pubg.extras).toEqual({});

    const pitch = buildRegistrationRequest(
      eventContent,
      draft({
        competitionId: 'launchpad-live',
        team: team(1, {
          prototypeLink: ' https://example.com ',
          members: [member(2, { affiliation: 'outsider', cnic: '00000 7654321 1' })],
        }),
      }),
      files,
      ack,
    );
    expect(pitch.team).toMatchObject({
      teamName: 'Test Team',
      captainInGameId: '',
      startupName: 'Test Startup',
      prototypeLink: 'https://example.com',
    });
    // Teammates inherit the BULC leader's university and tier: no CNIC kept.
    expect(pitch.team?.members[0]).toMatchObject({
      inGameId: '',
      cnic: '',
      affiliation: 'bulc',
      university: pitch.participant.university,
    });
    // The pitch deck is submitted after registration.
    expect(pitch.pitch).toBeNull();
  });
});

describe('validateRegistrationRequest', () => {
  const build = (overrides: Partial<RegistrationDraft>) =>
    buildRegistrationRequest(eventContent, draft(overrides), files, ack);

  it('accepts a complete Launchpad Live entry without a pitch deck, and refuses files', () => {
    const request = build({ competitionId: 'launchpad-live', team: team(1) });
    expect(request.pitch).toBeNull();
    expect(validateRegistrationRequest(eventContent, request)).toEqual({
      fieldErrors: {},
      problems: [],
    });
    const withDeck: RegistrationRequest = {
      ...request,
      pitch: { deck: { name: 'deck.pdf', size: 10, type: 'application/pdf' }, visuals: [] },
    };
    expect(validateRegistrationRequest(eventContent, withDeck).problems).toContain(
      'File uploads do not apply to this competition.',
    );
  });

  it('records an external leader’s teammates as external, each with their own CNIC', () => {
    const request = build({
      affiliation: 'outsider',
      competitionId: 'launchpad-live',
      participant: participant({
        university: 'Another University',
        department: '',
        semester: '',
        enrollmentNumber: '',
        cnic: '00000-1111111-1',
      }),
      team: team(1, {
        members: [
          member(2, { affiliation: 'bulc', university: 'Ignored', cnic: '00000 7654321 1' }),
        ],
      }),
    });
    expect(request.team?.members[0]).toMatchObject({
      affiliation: 'outsider',
      university: 'Another University',
      cnic: '0000076543211',
    });
  });

  it('rejects a real-looking CNIC in the demo', () => {
    const request = build({
      affiliation: 'outsider',
      competitionId: 'ctf',
      participant: participant({ enrollmentNumber: '', cnic: '90000-1234567-1' }),
    });
    expect(validateRegistrationRequest(eventContent, request).fieldErrors).toHaveProperty(
      'participant.cnic',
    );
  });

  it('rejects fields that do not belong to the chosen options', () => {
    const request = build({ competitionId: 'ctf' });
    const tampered: RegistrationRequest = {
      ...request,
      participant: { ...request.participant, cnic: '0000012345671' },
      pitch: { deck: pdf(), visuals: [] },
    };
    expect(validateRegistrationRequest(eventContent, tampered).problems).toEqual([
      'A CNIC is asked only from students of other universities.',
      'File uploads do not apply to this competition.',
    ]);

    const dj = build({ mode: 'social_only' });
    const djTampered: RegistrationRequest = {
      ...dj,
      participant: { ...dj.participant, department: 'CS' },
    };
    expect(validateRegistrationRequest(eventContent, djTampered).problems).toContain(
      'A DJ Night ticket does not need department or semester details.',
    );
  });
});

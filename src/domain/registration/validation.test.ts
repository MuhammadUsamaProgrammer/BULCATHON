import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { member, participant, team } from '@/tests/registrationFactory';
import type { Competition, CompetitionId } from '../types';
import {
  validateExtras,
  validateImageFile,
  validateParticipant,
  validatePayment,
  validateTeam,
} from './validation';

const competition = (id: CompetitionId) =>
  eventContent.competitions.find((c) => c.id === id) as Competition;
const evidence = eventContent.payment.evidence;

describe('validateParticipant', () => {
  it('accepts complete BULC details', () => {
    expect(validateParticipant('bulc', participant())).toEqual({});
  });

  it('requires every field and a valid email and phone', () => {
    const errors = validateParticipant(
      'bulc',
      participant({
        fullName: ' ',
        email: 'not-an-email',
        phone: '123',
        university: '',
        department: '',
        semester: '',
        enrollmentNumber: '',
      }),
    );
    expect(Object.keys(errors).sort()).toEqual([
      'participant.department',
      'participant.email',
      'participant.enrollmentNumber',
      'participant.fullName',
      'participant.phone',
      'participant.semester',
      'participant.university',
    ]);
  });

  it('asks outsiders for no enrollment number', () => {
    expect(validateParticipant('outsider', participant({ enrollmentNumber: '' }))).toEqual({});
  });
});

describe('validateTeam', () => {
  const launchpad = competition('launchpad-live');
  const pubg = competition('pubg-mobile');

  it.each([
    [0, true],
    [3, true],
    [4, false],
  ])('Launchpad Live with %i other members (size %#) valid=%s', (others, valid) => {
    const errors = validateTeam(launchpad, participant(), team(others));
    expect('team.size' in errors).toBe(!valid);
  });

  it.each([
    [2, false],
    [3, true],
    [4, false],
  ])(
    'PUBG Mobile with %i other members valid=%s (exactly four including captain)',
    (others, valid) => {
      const errors = validateTeam(pubg, participant(), team(others));
      expect('team.size' in errors).toBe(!valid);
    },
  );

  it('requires an in-game ID for PUBG members and the captain, but not member email', () => {
    const errors = validateTeam(
      pubg,
      participant(),
      team(3, {
        captainInGameId: '',
        members: [member(2, { email: '' }), member(3, { inGameId: '' }), member(4)],
      }),
    );
    expect(errors['team.captainInGameId']).toBeDefined();
    expect(errors['team.members.1.inGameId']).toBeDefined();
    expect(errors['team.members.0.email']).toBeUndefined();
  });

  it('requires member email and startup details for Launchpad Live', () => {
    const errors = validateTeam(
      launchpad,
      participant(),
      team(1, { startupName: '', startupDescription: '', members: [member(2, { email: '' })] }),
    );
    expect(errors['team.startupName']).toBeDefined();
    expect(errors['team.startupDescription']).toBeDefined();
    expect(errors['team.members.0.email']).toBeDefined();
  });

  it('rejects a member who repeats the captain (normalized email or phone)', () => {
    const errors = validateTeam(
      launchpad,
      participant({ email: 'Captain@Example.com', phone: '0300 1111111' }),
      team(2, {
        members: [
          member(2, { email: ' captain@example.com ' }),
          member(3, { phone: '+92 300 1111111' }),
        ],
      }),
    );
    expect(errors['team.members.0.email']).toBe('This email is already used by you.');
    expect(errors['team.members.1.phone']).toBe('This number is already used by you.');
  });

  it('rejects two members sharing an identity', () => {
    const errors = validateTeam(
      pubg,
      participant(),
      team(3, { members: [member(2), member(3, { phone: '0300 2222202' }), member(4)] }),
    );
    expect(errors['team.members.1.phone']).toBe('This number is already used by member 2.');
  });
});

describe('validateExtras', () => {
  it('keeps gaming handles and MUN fields optional until confirmed', () => {
    expect(validateExtras(competition('chess'), {})).toEqual({});
    expect(validateExtras(competition('mun'), {})).toEqual({});
  });

  it('enforces a configured requirement', () => {
    const chess = structuredClone(competition('chess'));
    const [field] = chess.extraFields;
    if (field) field.required = true;
    expect(validateExtras(chess, {})).toHaveProperty('extras.gamingHandle');
  });
});

describe('payment evidence', () => {
  const png = { name: 'proof.png', size: 200_000, type: 'image/png' };

  it('requires a transaction ID and screenshot', () => {
    expect(Object.keys(validatePayment('', null, evidence)).sort()).toEqual([
      'payment.screenshot',
      'payment.transactionId',
    ]);
    expect(validatePayment('DEMO-TXN-123456', png, evidence)).toEqual({});
  });

  it('rejects malformed transaction IDs', () => {
    expect(validatePayment('12', png, evidence)).toHaveProperty('payment.transactionId');
    expect(validatePayment('abc def ghi', png, evidence)).toHaveProperty('payment.transactionId');
  });

  it('rejects disallowed types, oversized and empty files', () => {
    expect(
      validateImageFile({ ...png, type: 'application/pdf' }, evidence, 'Screenshot', true),
    ).toMatch(/JPEG, PNG or WebP/);
    expect(
      validateImageFile({ ...png, size: 5 * 1024 * 1024 + 1 }, evidence, 'Screenshot', true),
    ).toMatch(/5 MB or smaller/);
    expect(validateImageFile({ ...png, size: 0 }, evidence, 'Screenshot', true)).toMatch(/empty/);
    expect(validateImageFile(null, evidence, 'Student ID', false)).toBeNull();
  });
});

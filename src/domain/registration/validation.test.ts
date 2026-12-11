import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { member, participant, pdf, SYNTHETIC_CNIC, team } from '@/tests/registrationFactory';
import type { Competition, CompetitionId } from '../types';
import { formatCnic, maskCnic, normalizeCnic } from './cnic';
import {
  validateCnicField,
  validateExtras,
  validateImageFile,
  validateOptionalLink,
  validateParticipant,
  normalizeTransactionId,
  validatePayment,
  validatePitchFiles,
  validateTeam,
  validateUpload,
} from './validation';

const competition = (id: CompetitionId) =>
  eventContent.competitions.find((c) => c.id === id) as Competition;
const evidence = eventContent.payment.evidence;
const uploads = eventContent.registration.uploads;
const demo = { demo: true };
const live = { demo: false };

const outsider = (overrides = {}) =>
  participant({
    university: 'Demo University',
    enrollmentNumber: '',
    cnic: SYNTHETIC_CNIC,
    ...overrides,
  });

describe('CNIC format', () => {
  it('accepts 13 digits or the dashed form and normalizes to digits', () => {
    expect(normalizeCnic('90000-1234567-1')).toBe('9000012345671');
    expect(normalizeCnic(' 9000012345671 ')).toBe('9000012345671');
    expect(normalizeCnic('90000 1234567 1')).toBe('9000012345671');
  });

  it('rejects wrong lengths, misplaced dashes and letters', () => {
    for (const bad of ['900001234567', '90000123456712', '9000-01234567-1', '90000-1234567-X']) {
      expect(normalizeCnic(bad)).toBeNull();
    }
  });

  it('formats and masks, showing only the last four digits', () => {
    expect(formatCnic('9000012345671')).toBe('90000-1234567-1');
    expect(maskCnic('90000-1234567-1')).toBe('•••••-••••567-1');
  });

  it('accepts only synthetic CNICs in the demo', () => {
    expect(validateCnicField('90000-1234567-1', 'CNIC', demo)).toMatch(/synthetic/);
    expect(validateCnicField(SYNTHETIC_CNIC, 'CNIC', demo)).toBeNull();
    expect(validateCnicField('90000-1234567-1', 'CNIC', live)).toBeNull();
    expect(validateCnicField('', 'CNIC', live)).toMatch(/required/);
    expect(validateCnicField('123', 'CNIC', live)).toMatch(/13 digits/);
  });
});

describe('validateParticipant', () => {
  it('accepts complete BULC details', () => {
    expect(validateParticipant('competition', 'bulc', participant(), demo)).toEqual({});
  });

  it('requires every competition field and a valid email and phone', () => {
    const errors = validateParticipant(
      'competition',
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
      demo,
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

  it('asks outsiders for a CNIC instead of an enrollment number', () => {
    expect(validateParticipant('competition', 'outsider', outsider(), demo)).toEqual({});
    expect(
      validateParticipant('competition', 'outsider', outsider({ cnic: '' }), demo),
    ).toHaveProperty('participant.cnic');
  });

  it('asks DJ-only buyers for contact details and the tier check only', () => {
    const bare = { university: '', department: '', semester: '' };
    expect(validateParticipant('social_only', 'outsider', outsider(bare), demo)).toEqual({});
    expect(validateParticipant('social_only', 'bulc', participant(bare), demo)).toEqual({});
    expect(
      Object.keys(
        validateParticipant(
          'social_only',
          'bulc',
          participant({ ...bare, enrollmentNumber: '' }),
          demo,
        ),
      ),
    ).toEqual(['participant.enrollmentNumber']);
  });
});

describe('validateTeam', () => {
  const launchpad = competition('launchpad-live');
  const pubg = competition('pubg-mobile');

  it.each([
    [0, true],
    [3, true],
    [4, false],
  ])('Launchpad Live with %i other members valid=%s', (others, valid) => {
    const errors = validateTeam(launchpad, participant(), team(others), demo);
    expect('team.size' in errors).toBe(!valid);
  });

  it.each([
    [2, false],
    [3, true],
    [4, false],
  ])(
    'PUBG Mobile with %i other members valid=%s (exactly four including captain)',
    (others, valid) => {
      const errors = validateTeam(pubg, participant(), team(others), demo);
      expect('team.size' in errors).toBe(!valid);
    },
  );

  it('identifies PUBG squads by captain: no squad name, optional in-game names and emails', () => {
    const errors = validateTeam(
      pubg,
      participant(),
      team(3, {
        teamName: '',
        captainInGameId: '',
        members: [member(2, { email: '' }), member(3, { inGameId: '' }), member(4)],
      }),
      demo,
    );
    expect(errors).toEqual({});
  });

  it('still requires PUBG player names, phones and universities', () => {
    const errors = validateTeam(
      pubg,
      participant(),
      team(3, {
        members: [member(2, { name: '', phone: '', university: '' }), member(3), member(4)],
      }),
      demo,
    );
    expect(Object.keys(errors).sort()).toEqual([
      'team.members.0.name',
      'team.members.0.phone',
      'team.members.0.university',
    ]);
  });

  it('requires member email, team name and a description for Launchpad Live; startup name is optional', () => {
    const errors = validateTeam(
      launchpad,
      participant(),
      team(1, {
        teamName: '',
        startupName: '',
        startupDescription: '',
        members: [member(2, { email: '' })],
      }),
      demo,
    );
    expect(errors['team.teamName']).toBeDefined();
    expect(errors['team.startupName']).toBeUndefined();
    expect(errors['team.startupDescription']).toBeDefined();
    expect(errors['team.members.0.email']).toBeDefined();
  });

  it('validates the optional prototype link', () => {
    expect(
      validateTeam(launchpad, participant(), team(0, { prototypeLink: 'example.com' }), demo),
    ).toHaveProperty('team.prototypeLink');
    expect(
      validateTeam(
        launchpad,
        participant(),
        team(0, { prototypeLink: 'https://example.com/demo' }),
        demo,
      ),
    ).toEqual({});
    expect(validateOptionalLink('javascript:alert(1)', 'Link')).toMatch(/https:/);
  });

  it('asks each outsider member for a CNIC and rejects one reused in the team', () => {
    const errors = validateTeam(
      launchpad,
      outsider(),
      team(2, {
        members: [
          member(2, { affiliation: 'outsider', cnic: '' }),
          member(3, { affiliation: 'outsider', cnic: SYNTHETIC_CNIC }),
        ],
      }),
      demo,
    );
    expect(errors['team.members.0.cnic']).toMatch(/required/);
    expect(errors['team.members.1.cnic']).toBe('This CNIC is already used by you.');
  });

  it('does not ask BULC members for a CNIC', () => {
    expect(validateTeam(launchpad, participant(), team(2), demo)).toEqual({});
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
      demo,
    );
    expect(errors['team.members.0.email']).toBe('This email is already used by you.');
    expect(errors['team.members.1.phone']).toBe('This number is already used by you.');
  });

  it('rejects two members sharing an identity', () => {
    const errors = validateTeam(
      pubg,
      participant(),
      team(3, { members: [member(2), member(3, { phone: '0300 2222202' }), member(4)] }),
      demo,
    );
    expect(errors['team.members.1.phone']).toBe('This number is already used by member 2.');
  });
});

describe('Launchpad Live files', () => {
  it('requires a PDF, PPT or PPTX pitch deck up to 10 MB', () => {
    expect(validatePitchFiles(null, [], uploads)).toHaveProperty('pitch.deck');
    expect(validatePitchFiles(pdf(), [], uploads)).toEqual({});
    expect(
      validatePitchFiles(
        pdf({
          name: 'deck.pptx',
          type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        }),
        [],
        uploads,
      ),
    ).toEqual({});
    // Some systems report no type for presentations; the extension decides.
    expect(validatePitchFiles(pdf({ name: 'deck.ppt', type: '' }), [], uploads)).toEqual({});
    expect(validatePitchFiles(pdf({ name: 'deck.docx', type: '' }), [], uploads)).toHaveProperty(
      'pitch.deck',
    );
    expect(
      validatePitchFiles(pdf({ name: 'deck.pdf', type: 'image/png' }), [], uploads),
    ).toHaveProperty('pitch.deck');
    expect(validatePitchFiles(pdf({ size: 10 * 1024 * 1024 + 1 }), [], uploads)).toHaveProperty(
      'pitch.deck',
    );
  });

  it('allows up to three optional image visuals', () => {
    const image = { name: 'shot.png', size: 1000, type: 'image/png' };
    expect(validatePitchFiles(pdf(), [image, image, image], uploads)).toEqual({});
    expect(validatePitchFiles(pdf(), [image, image, image, image], uploads)).toHaveProperty(
      'pitch.visuals',
    );
    expect(
      validatePitchFiles(pdf(), [{ ...image, name: 'shot.gif', type: 'image/gif' }], uploads),
    ).toHaveProperty('pitch.visuals');
  });

  it('reports an empty upload', () => {
    expect(validateUpload(pdf({ size: 0 }), uploads.pitchDeck, 'Pitch deck', true)).toMatch(
      /empty/,
    );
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
  const sender = { senderName: 'Demo Holder', transactionId: 'DEMO-TXN-1234', paidAmount: '1000' };

  it('requires sender name, transaction ID, amount paid and a screenshot (D10)', () => {
    expect(
      Object.keys(
        validatePayment({ senderName: '', transactionId: '', paidAmount: '' }, null, evidence),
      ).sort(),
    ).toEqual([
      'payment.screenshot',
      'payment.sender.paidAmount',
      'payment.sender.senderName',
      'payment.sender.transactionId',
    ]);
    expect(validatePayment(sender, png, evidence)).toEqual({});
  });

  it('checks the transaction ID and amount formats', () => {
    for (const bad of ['ab', '#12345', 'x'.repeat(41)]) {
      expect(validatePayment({ ...sender, transactionId: bad }, png, evidence)).toHaveProperty(
        'payment.sender.transactionId',
      );
    }
    for (const bad of ['0', '12.5', '-100', 'abc']) {
      expect(validatePayment({ ...sender, paidAmount: bad }, png, evidence)).toHaveProperty(
        'payment.sender.paidAmount',
      );
    }
    expect(validatePayment({ ...sender, paidAmount: '1,000' }, png, evidence)).toEqual({});
    expect(normalizeTransactionId(' ft-2026/12 34 ')).toBe('FT20261234');
  });

  it('rejects disallowed types, oversized and empty files', () => {
    expect(
      validateImageFile({ ...png, type: 'application/pdf' }, evidence, 'Screenshot', true),
    ).toMatch(/JPEG, PNG or WebP/);
    expect(
      validateImageFile({ ...png, size: 5 * 1024 * 1024 + 1 }, evidence, 'Screenshot', true),
    ).toMatch(/4 MB or smaller/);
    expect(validateImageFile({ ...png, size: 0 }, evidence, 'Screenshot', true)).toMatch(/empty/);
    expect(validateImageFile(null, evidence, 'Screenshot', false)).toBeNull();
  });
});

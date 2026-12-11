import type {
  FileMeta,
  ParticipantDetails,
  RegistrationRecord,
  TeamInput,
  TeamMemberInput,
} from '@/domain/registration/types';

let counter = 0;

export function participant(overrides: Partial<ParticipantDetails> = {}): ParticipantDetails {
  return {
    fullName: 'Test Participant',
    email: 'participant@example.com',
    phone: '0300 1111111',
    university: 'Bahria University Lahore Campus',
    department: 'Computer Science',
    semester: '5',
    enrollmentNumber: '03-134231-001',
    cnic: '',
    ...overrides,
  };
}

export function member(index: number, overrides: Partial<TeamMemberInput> = {}): TeamMemberInput {
  return {
    name: `Member ${index}`,
    email: `member${index}@example.com`,
    phone: `0300 22222${String(index).padStart(2, '0')}`,
    university: 'Bahria University Lahore Campus',
    affiliation: 'bulc',
    inGameId: `player${index}`,
    cnic: '',
    ...overrides,
  };
}

export function team(memberCount: number, overrides: Partial<TeamInput> = {}): TeamInput {
  return {
    teamName: 'Test Team',
    members: Array.from({ length: memberCount }, (_, i) => member(i + 2)),
    captainInGameId: 'captain1',
    startupName: 'Test Startup',
    startupDescription: 'A synthetic idea for tests.',
    prototypeLink: '',
    ...overrides,
  };
}

/** A synthetic active registration record for tests. */
export function record(overrides: Partial<RegistrationRecord> = {}): RegistrationRecord {
  counter += 1;
  return {
    id: `DEMO-BULC-TEST${counter}`,
    createdAt: '2026-12-01T10:00:00.000Z',
    mode: 'competition',
    affiliation: 'bulc',
    competitionId: 'cloud-quest',
    participant: participant(),
    studentIdFile: null,
    team: null,
    pitch: null,
    extras: {},
    socialEntitlement: 'none',
    quote: {
      lines: [],
      total: 300,
      currency: 'PKR',
      configVersion: 1,
      feeBasis: 'Per person',
      socialEntitlement: 'none',
      notices: [],
      requiresPolicyApproval: false,
    },
    payment: {
      sender: {
        senderName: 'Test Participant',
        transactionId: 'DEMO-TXN-1234',
        paidAmount: '1000',
      },
      transactionId: null,
      screenshot: { name: 'p.png', size: 1000, type: 'image/png' },
    },
    status: 'pending_verification',
    history: [],
    isDemo: true,
    ...overrides,
  };
}

/** Synthetic CNIC accepted by the demo (prefix 00000). */
export const SYNTHETIC_CNIC = '00000-1234567-1';

export const pdf = (overrides: Partial<FileMeta> = {}): FileMeta => ({
  name: 'deck.pdf',
  size: 200_000,
  type: 'application/pdf',
  ...overrides,
});

import type { Quote, RegistrationRecord } from '@/domain/registration/types';

/**
 * Synthetic demo registrations for the Phase 1 walkthrough.
 *
 * Every person here is fictional: names are labelled "Demo", emails use the
 * reserved example.com domain and phone numbers are placeholders. These are
 * not canonical event facts and never reach production.
 */

const screenshot = { name: 'demo-payment.png', size: 184_320, type: 'image/png' };

/** Synthetic payment details; transaction IDs are placeholders. */
function sender(n: number) {
  return {
    senderName: `Demo Participant ${String(n).padStart(2, '0')}`,
    transactionId: `DEMO-TXN-2000${String(n).padStart(2, '0')}`,
    paidAmount: '',
  };
}

/** Synthetic CNIC (no real CNIC starts with 00000). */
const demoCnic = (n: number) => `00000000000${String(n).padStart(2, '0')}`;

function quote(total: number, overrides: Partial<Quote> = {}): Quote {
  return {
    lines: [],
    total,
    currency: 'PKR',
    configVersion: 1,
    feeBasis: 'Per person',
    socialEntitlement: 'none',
    notices: [],
    requiresPolicyApproval: false,
    ...overrides,
  };
}

function person(n: number, university = 'Bahria University Lahore Campus') {
  const id = String(n).padStart(2, '0');
  return {
    fullName: `Demo Participant ${id}`,
    email: `demo.participant${id}@example.com`,
    phone: `+92 300 00000${id}`,
    university,
    department: 'Computer Science',
    semester: '5',
    enrollmentNumber: university.startsWith('Bahria') ? `03-DEMO-0${id}` : '',
    cnic: university.startsWith('Bahria') ? '' : demoCnic(n),
  };
}

const history = (at: string, confirmedAt?: string, rejectedAt?: string) => [
  { status: 'pending_verification' as const, at, actor: 'Registrant', note: null },
  ...(confirmedAt
    ? [{ status: 'confirmed' as const, at: confirmedAt, actor: 'Demo organizer', note: null }]
    : []),
  ...(rejectedAt
    ? [
        {
          status: 'rejected' as const,
          at: rejectedAt,
          actor: 'Demo organizer',
          note: 'Payment could not be matched (demo).',
        },
      ]
    : []),
];

export const DEMO_REGISTRATIONS: RegistrationRecord[] = [
  {
    id: 'DEMO-BULC-7KQ2M9XA',
    createdAt: '2026-12-01T09:12:00.000Z',
    mode: 'competition',
    affiliation: 'bulc',
    competitionId: 'ctf',
    participant: person(1),
    // Legacy record from before the revision: transaction ID, no sender details.
    studentIdFile: null,
    team: null,
    pitch: null,
    extras: {},
    socialEntitlement: 'addon',
    quote: quote(800, { socialEntitlement: 'addon' }),
    payment: { sender: null, transactionId: 'DEMO-TXN-100001', screenshot },
    status: 'confirmed',
    history: history('2026-12-01T09:12:00.000Z', '2026-12-01T11:40:00.000Z'),
    isDemo: true,
  },
  {
    id: 'DEMO-BULC-R4TW8PNC',
    createdAt: '2026-12-01T10:05:00.000Z',
    mode: 'competition',
    affiliation: 'outsider',
    competitionId: 'ctf',
    participant: person(2, 'Demo University of Technology'),
    studentIdFile: null,
    team: null,
    pitch: null,
    extras: {},
    socialEntitlement: 'included',
    quote: quote(1000, { socialEntitlement: 'included' }),
    payment: { sender: sender(2), transactionId: null, screenshot },
    status: 'pending_verification',
    history: history('2026-12-01T10:05:00.000Z'),
    isDemo: true,
  },
  {
    id: 'DEMO-BULC-H3VN6ZJE',
    createdAt: '2026-12-01T10:30:00.000Z',
    mode: 'competition',
    affiliation: 'bulc',
    competitionId: 'vibe-coding',
    participant: person(3),
    studentIdFile: null,
    team: null,
    pitch: null,
    extras: {},
    socialEntitlement: 'none',
    quote: quote(300),
    payment: { sender: sender(3), transactionId: null, screenshot },
    status: 'pending_verification',
    history: history('2026-12-01T10:30:00.000Z'),
    isDemo: true,
  },
  {
    id: 'DEMO-BULC-M8PX2KQD',
    createdAt: '2026-12-01T11:02:00.000Z',
    mode: 'competition',
    affiliation: 'bulc',
    competitionId: 'pubg-mobile',
    participant: person(4),
    studentIdFile: null,
    // Squads are identified by the captain's name; in-game names are optional.
    team: {
      teamName: '',
      members: [5, 6, 7].map((n) => ({
        name: `Demo Player ${n}`,
        email: '',
        phone: `+92 300 00000${String(n).padStart(2, '0')}`,
        university: 'Bahria University Lahore Campus',
        affiliation: 'bulc' as const,
        inGameId: n === 7 ? '' : `DemoPlayer${n}`,
        cnic: '',
      })),
      captainInGameId: 'DemoCaptain4',
      startupName: '',
      startupDescription: '',
      prototypeLink: '',
    },
    pitch: null,
    extras: {},
    socialEntitlement: 'none',
    quote: quote(1000, { feeBasis: 'Per squad of 4' }),
    payment: { sender: sender(4), transactionId: null, screenshot },
    status: 'confirmed',
    history: history('2026-12-01T11:02:00.000Z', '2026-12-01T12:15:00.000Z'),
    isDemo: true,
  },
  {
    id: 'DEMO-BULC-Q2ZB5WTH',
    createdAt: '2026-12-01T11:20:00.000Z',
    mode: 'competition',
    affiliation: 'outsider',
    competitionId: 'launchpad-live',
    participant: person(8, 'Demo Institute of Business'),
    studentIdFile: null,
    team: {
      teamName: 'Demo Founders',
      members: [
        {
          name: 'Demo Founder 9',
          email: 'demo.participant09@example.com',
          phone: '+92 300 0000009',
          university: 'Demo Institute of Business',
          affiliation: 'outsider',
          inGameId: '',
          cnic: demoCnic(9),
        },
      ],
      captainInGameId: '',
      startupName: 'Demo Water Access',
      startupDescription: 'A synthetic pitch used to demonstrate the review screen.',
      prototypeLink: 'https://example.com/demo-prototype',
    },
    pitch: {
      deck: { name: 'demo-pitch-deck.pdf', size: 1_048_576, type: 'application/pdf' },
      visuals: [{ name: 'demo-visual.png', size: 204_800, type: 'image/png' }],
    },
    extras: {},
    socialEntitlement: 'included_coverage_unresolved',
    quote: quote(2500, {
      feeBasis: 'Per team of 1–4',
      socialEntitlement: 'included_coverage_unresolved',
      requiresPolicyApproval: true,
    }),
    payment: { sender: sender(8), transactionId: null, screenshot },
    status: 'rejected',
    history: history('2026-12-01T11:20:00.000Z', undefined, '2026-12-01T13:00:00.000Z'),
    isDemo: true,
  },
  {
    id: 'DEMO-BULC-W9DK3RFY',
    createdAt: '2026-12-01T12:45:00.000Z',
    mode: 'social_only',
    affiliation: 'outsider',
    competitionId: null,
    participant: person(10, 'Demo University of Technology'),
    studentIdFile: null,
    team: null,
    pitch: null,
    extras: {},
    socialEntitlement: 'standalone',
    quote: quote(1000, { socialEntitlement: 'standalone' }),
    payment: { sender: sender(10), transactionId: null, screenshot },
    status: 'pending_verification',
    history: history('2026-12-01T12:45:00.000Z'),
    isDemo: true,
  },
];

/** Identity used by the "clash" demo scenario (synthetic). */
export const DEMO_CLASH_IDENTITY = {
  email: 'clash.demo@example.com',
  phone: '0300 0000099',
} as const;

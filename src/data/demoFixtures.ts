import type { Quote, RegistrationRecord } from '@/domain/registration/types';

/**
 * Synthetic demo registrations for the Phase 1 walkthrough.
 *
 * Every person here is fictional: names are labelled "Demo", emails use the
 * reserved example.com domain and phone numbers are placeholders. These are
 * not canonical event facts and never reach production.
 */

const screenshot = { name: 'demo-payment.png', size: 184_320, type: 'image/png' };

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
    studentIdFile: null,
    team: null,
    extras: {},
    socialEntitlement: 'addon',
    quote: quote(800, { socialEntitlement: 'addon' }),
    payment: { transactionId: 'DEMO-TXN-100001', screenshot },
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
    extras: {},
    socialEntitlement: 'included',
    quote: quote(1000, { socialEntitlement: 'included' }),
    payment: { transactionId: 'DEMO-TXN-100002', screenshot },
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
    extras: {},
    socialEntitlement: 'none',
    quote: quote(300),
    payment: { transactionId: 'DEMO-TXN-100003', screenshot },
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
    team: {
      teamName: 'Demo Squad Alpha',
      members: [5, 6, 7].map((n) => ({
        name: `Demo Player ${n}`,
        email: '',
        phone: `+92 300 00000${String(n).padStart(2, '0')}`,
        university: 'Bahria University Lahore Campus',
        affiliation: 'bulc' as const,
        inGameId: `DemoPlayer${n}`,
      })),
      captainInGameId: 'DemoCaptain4',
      startupName: '',
      startupDescription: '',
    },
    extras: {},
    socialEntitlement: 'none',
    quote: quote(1000, { feeBasis: 'Per squad of 4' }),
    payment: { transactionId: 'DEMO-TXN-100004', screenshot },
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
        },
      ],
      captainInGameId: '',
      startupName: 'Demo Water Access',
      startupDescription: 'A synthetic pitch used to demonstrate the review screen.',
    },
    extras: {},
    socialEntitlement: 'included_coverage_unresolved',
    quote: quote(2500, {
      feeBasis: 'Per team of 1–4',
      socialEntitlement: 'included_coverage_unresolved',
      requiresPolicyApproval: true,
    }),
    payment: { transactionId: 'DEMO-TXN-100005', screenshot },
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
    extras: {},
    socialEntitlement: 'standalone',
    quote: quote(1000, { socialEntitlement: 'standalone' }),
    payment: { transactionId: 'DEMO-TXN-100006', screenshot },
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

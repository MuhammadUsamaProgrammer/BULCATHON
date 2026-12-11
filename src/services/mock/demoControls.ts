import { DEMO_COUPONS } from '@/data/demoCoupons';
import { DEMO_CLASH_IDENTITY } from '@/data/demoFixtures';
import type { RegistrationRecord } from '@/domain/registration/types';
import type { DemoControls, DemoScenario, DemoScenarioId } from '../contracts/demo';
import type { DemoState, DemoStore } from './demoStore';
import { countHolds } from './mockContentService';

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'ctf-last-seat',
    title: 'CTF: one seat left',
    description: 'Fills CTF to 24 of 25 seats so the next registration takes the last one.',
  },
  {
    id: 'ctf-full',
    title: 'CTF: sold out',
    description: 'Fills all 25 CTF seats; registration closes automatically.',
  },
  {
    id: 'clash',
    title: 'Clash with an existing entry',
    description: `Adds a Cloud Quest registration for ${DEMO_CLASH_IDENTITY.email} / ${DEMO_CLASH_IDENTITY.phone}. Register with either to see the clash rule.`,
  },
  {
    id: 'competition-closed',
    title: 'Chess registration closed',
    description: 'Turns off registration for Chess only.',
  },
  {
    id: 'registration-closed',
    title: 'All registration closed',
    description: 'Turns off the global registration switch.',
  },
  {
    id: 'deadline-passed',
    title: 'Deadline passed',
    description: 'Sets the registration deadline to one hour ago.',
  },
  {
    id: 'submission-failure',
    title: 'Next submission fails',
    description: 'The next submit returns a simulated network error; retrying succeeds once.',
  },
  {
    id: 'fee-change',
    title: 'Organizer changes a fee',
    description:
      'Raises the BULC social add-on by Rs 100 and bumps the config version, so an open wizard must re-confirm the amount.',
  },
  {
    id: 'demo-coupons',
    title: 'Add synthetic test coupons',
    description:
      'Adds DEMO-FIXED100 (Rs 100 off), DEMO-10OFF (10%), DEMO-COMP10 (10% of the competition fee), DEMO-FULL (100%, blocked), DEMO-EXPIRED and DEMO-OFF. Not real promotions.',
  },
];

function fillCtf(state: DemoState, target: number): DemoState {
  const { pending, confirmed } = countHolds(state, 'ctf');
  const current = pending + confirmed;
  const extra = Math.max(0, target - current);
  const synthetic = state.syntheticHolds.ctf ?? { pending: 0, confirmed: 0 };
  return {
    ...state,
    syntheticHolds: {
      ...state.syntheticHolds,
      ctf: { pending: synthetic.pending + extra, confirmed: synthetic.confirmed },
    },
  };
}

function clashRecord(at: string): RegistrationRecord {
  return {
    id: 'DEMO-BULC-CLASH0001',
    createdAt: at,
    mode: 'competition',
    affiliation: 'bulc',
    competitionId: 'cloud-quest',
    participant: {
      fullName: 'Demo Clash Participant',
      email: DEMO_CLASH_IDENTITY.email,
      phone: DEMO_CLASH_IDENTITY.phone,
      university: 'Bahria University Lahore Campus',
      department: 'Computer Science',
      semester: '3',
      enrollmentNumber: '03-DEMO-099',
      cnic: '',
    },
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
        senderName: 'Demo Clash Participant',
        transactionId: 'DEMO-TXN-0099',
        paidAmount: '1000',
      },
      transactionId: null,
      screenshot: { name: 'demo-payment.png', size: 120_000, type: 'image/png' },
    },
    status: 'pending_verification',
    history: [{ status: 'pending_verification', at, actor: 'Registrant', note: null }],
    isDemo: true,
  };
}

/** Deterministic presets for demonstrating edge cases without real data. */
export function createDemoControls(store: DemoStore): DemoControls {
  const apply =
    (id: DemoScenarioId) =>
    (state: DemoState): DemoState => {
      const now = store.now();
      switch (id) {
        case 'ctf-last-seat':
          return fillCtf(state, 24);
        case 'ctf-full':
          return fillCtf(state, 25);
        case 'clash':
          return state.registrations.some((record) => record.id === 'DEMO-BULC-CLASH0001')
            ? state
            : { ...state, registrations: [...state.registrations, clashRecord(now.toISOString())] };
        case 'competition-closed':
          return {
            ...state,
            content: {
              ...state.content,
              competitions: state.content.competitions.map((competition) =>
                competition.id === 'chess'
                  ? { ...competition, registrationOpen: false }
                  : competition,
              ),
            },
          };
        case 'registration-closed':
          return {
            ...state,
            content: {
              ...state.content,
              registration: { ...state.content.registration, globalOpen: false },
            },
          };
        case 'deadline-passed': {
          const past = new Date(now.getTime() - 60 * 60 * 1000).toISOString().replace('.000Z', 'Z');
          return {
            ...state,
            content: {
              ...state.content,
              registration: { ...state.content.registration, deadline: past },
            },
          };
        }
        case 'submission-failure':
          return { ...state, failNextSubmissions: state.failNextSubmissions + 1 };
        case 'demo-coupons': {
          const existing = new Set(state.coupons.map((coupon) => coupon.code));
          return {
            ...state,
            coupons: [
              ...state.coupons,
              ...DEMO_COUPONS.filter((coupon) => !existing.has(coupon.code)),
            ],
          };
        }
        case 'fee-change':
          return {
            ...state,
            content: {
              ...state.content,
              djNight: {
                ...state.content.djNight,
                bulcAddOn: state.content.djNight.bulcAddOn + 100,
              },
              registration: {
                ...state.content.registration,
                configVersion: state.content.registration.configVersion + 1,
              },
            },
          };
      }
    };

  return {
    scenarios: DEMO_SCENARIOS,
    applyScenario: (id) => store.setState(apply(id)),
    reset: () => store.reset(),
  };
}

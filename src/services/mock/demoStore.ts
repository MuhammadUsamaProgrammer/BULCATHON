import { eventContent as canonicalContent } from '@/data/eventContent';
import type { Coupon } from '@/domain/registration/coupons';
import type { EmailEvent, RegistrationRecord } from '@/domain/registration/types';
import type { CompetitionId, EventContent } from '@/domain/types';

export interface MockHoldCounts {
  pending: number;
  confirmed: number;
}

/** Demo organizer session. Phase 1 only; not real authentication. */
export interface DemoAdminSession {
  displayName: string;
  role: 'demo_organizer' | 'viewer';
  isDemo: true;
}

export interface DemoState {
  content: EventContent;
  /** Synthetic aggregate holds that have no backing record (scenario presets). */
  syntheticHolds: Partial<Record<CompetitionId, MockHoldCounts>>;
  registrations: RegistrationRecord[];
  /** Discount coupons; none by default (no invented promotions). */
  coupons: Coupon[];
  emailEvents: EmailEvent[];
  /** Number of upcoming submissions that fail with a simulated network error. */
  failNextSubmissions: number;
  /** Idempotency key → payload fingerprint and stored result. */
  submissions: Record<string, { fingerprint: string; registrationId: string }>;
  adminSession: DemoAdminSession | null;
}

export interface DemoStoreOptions {
  content?: EventContent;
  holds?: Partial<Record<CompetitionId, MockHoldCounts>>;
  registrations?: RegistrationRecord[];
  coupons?: Coupon[];
  /** Clock used for deadlines and timestamps. */
  now?: () => Date;
}

export interface DemoStore {
  getState(): DemoState;
  setState(update: (state: DemoState) => DemoState): void;
  subscribe(listener: () => void): () => void;
  reset(): void;
  now(): Date;
}

/**
 * In-memory Phase 1 store shared by the public site, the wizard and the admin
 * demo. Nothing is persisted: reloading the page restores the initial
 * synthetic state, and selected files never enter the store.
 */
export function createDemoStore(options: DemoStoreOptions = {}): DemoStore {
  const initial = (): DemoState => ({
    content: structuredClone(options.content ?? canonicalContent),
    syntheticHolds: structuredClone(options.holds ?? {}),
    registrations: structuredClone(options.registrations ?? []),
    coupons: structuredClone(options.coupons ?? []),
    emailEvents: [],
    failNextSubmissions: 0,
    submissions: {},
    adminSession: null,
  });

  let state = initial();
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of listeners) listener();
  };

  return {
    getState: () => state,
    setState(update) {
      state = update(state);
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reset() {
      // Resetting demo data keeps the organizer signed in.
      state = { ...initial(), adminSession: state.adminSession };
      notify();
    },
    now: options.now ?? (() => new Date()),
  };
}

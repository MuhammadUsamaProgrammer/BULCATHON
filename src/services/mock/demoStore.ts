import { eventContent as canonicalContent } from '@/data/eventContent';
import type { EmailEvent, RegistrationRecord } from '@/domain/registration/types';
import type { CompetitionId, EventContent } from '@/domain/types';

export interface MockHoldCounts {
  pending: number;
  confirmed: number;
}

export interface DemoState {
  content: EventContent;
  /** Synthetic aggregate holds that have no backing record (scenario presets). */
  syntheticHolds: Partial<Record<CompetitionId, MockHoldCounts>>;
  registrations: RegistrationRecord[];
  emailEvents: EmailEvent[];
  /** Number of upcoming submissions that fail with a simulated network error. */
  failNextSubmissions: number;
  /** Idempotency key → payload fingerprint and stored result. */
  submissions: Record<string, { fingerprint: string; registrationId: string }>;
}

export interface DemoStoreOptions {
  content?: EventContent;
  holds?: Partial<Record<CompetitionId, MockHoldCounts>>;
  registrations?: RegistrationRecord[];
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
    emailEvents: [],
    failNextSubmissions: 0,
    submissions: {},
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
      state = initial();
      notify();
    },
    now: options.now ?? (() => new Date()),
  };
}

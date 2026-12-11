import type { Coupon } from '@/domain/registration/coupons';
import type { RegistrationRecord } from '@/domain/registration/types';
import type { CompetitionId, EventContent } from '@/domain/types';
import type { Services } from '../contracts';
import { createDemoControls } from './demoControls';
import { createDemoStore, type DemoStore, type MockHoldCounts } from './demoStore';
import { createMockAdminService, createMockAuthService } from './mockAdminService';
import { createMockContentService } from './mockContentService';
import { createMockRegistrationService } from './mockRegistrationService';

export interface MockServicesOptions {
  content?: {
    content?: EventContent;
    holds?: Partial<Record<CompetitionId, MockHoldCounts>>;
  };
  /** Initial synthetic registrations (defaults to none). */
  registrations?: RegistrationRecord[];
  /** Initial discount coupons (defaults to none). */
  coupons?: Coupon[];
  submitLatencyMs?: number;
  now?: () => Date;
}

export interface MockServices extends Services {
  /** Exposed for tests and the admin demo; not part of the Phase 2 contract. */
  store: DemoStore;
}

/** Builds the Phase 1 service registry. No Firebase, no network calls. */
export function createMockServices(options: MockServicesOptions = {}): MockServices {
  const store = createDemoStore({
    content: options.content?.content,
    holds: options.content?.holds,
    registrations: options.registrations,
    coupons: options.coupons,
    now: options.now,
  });
  return {
    store,
    content: createMockContentService(store),
    registration: createMockRegistrationService(store, {
      submitLatencyMs: options.submitLatencyMs,
    }),
    auth: createMockAuthService(store),
    admin: createMockAdminService(store),
    demo: createDemoControls(store),
  };
}

import type { Services } from '../contracts';
import { createMockContentService, type MockContentServiceOptions } from './mockContentService';

export interface MockServicesOptions {
  content?: MockContentServiceOptions;
}

/** Builds the Phase 1 service registry. No Firebase, no network calls. */
export function createMockServices(options: MockServicesOptions = {}): Services {
  return {
    content: createMockContentService(options.content),
  };
}

export { createMockContentService };

import type { ContentService } from './content';
import type { DemoControls } from './demo';
import type { RegistrationService } from './registration';

export type { CompetitionAvailability, ContentService } from './content';
export type { DemoControls, DemoScenario, DemoScenarioId } from './demo';
export type { ConflictCheckInput, RegistrationService, SubmissionReceipt } from './registration';
export type { Result, ServiceError, ServiceErrorCode } from './result';
export { fail, ok } from './result';

/**
 * Every backend capability the UI depends on, injected through
 * `ServicesProvider`. Admin services join this registry in Step 1.4.
 */
export interface Services {
  content: ContentService;
  registration: RegistrationService;
  /** Phase 1 only: demo scenario controls. Absent in production builds. */
  demo?: DemoControls;
}

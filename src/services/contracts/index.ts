import type { AdminService } from './admin';
import type { AuthService } from './auth';
import type { ContentService } from './content';
import type { DemoControls } from './demo';
import type { RegistrationService } from './registration';

export type {
  AdminService,
  CompetitionBreakdown,
  DashboardSummary,
  RegistrationDetail,
  RegistrationExport,
  VerificationDecision,
} from './admin';
export type { AdminSession, AuthService } from './auth';
export type { CompetitionAvailability, ContentService } from './content';
export type { DemoControls, DemoScenario, DemoScenarioId } from './demo';
export type { ConflictCheckInput, RegistrationService, SubmissionReceipt } from './registration';
export type { Result, ServiceError, ServiceErrorCode } from './result';
export { fail, ok } from './result';

/**
 * Every backend capability the UI depends on, injected through
 * `ServicesProvider`.
 */
export interface Services {
  content: ContentService;
  registration: RegistrationService;
  auth: AuthService;
  admin: AdminService;
  /** Phase 1 only: demo scenario controls. Absent in production builds. */
  demo?: DemoControls;
}

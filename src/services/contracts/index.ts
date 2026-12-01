import type { ContentService } from './content';

export type { CompetitionAvailability, ContentService } from './content';
export type { Result, ServiceError, ServiceErrorCode } from './result';
export { fail, ok } from './result';

/**
 * Every backend capability the UI depends on, injected through
 * `ServicesProvider`. Registration, admin and upload services join this
 * registry in the steps that implement them.
 */
export interface Services {
  content: ContentService;
}

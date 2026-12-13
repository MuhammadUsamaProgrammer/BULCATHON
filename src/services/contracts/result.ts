/**
 * Typed service results. Services never throw for expected failures; they
 * return `{ ok: false, error }` so the UI can render a specific state.
 */

export type ServiceErrorCode =
  | 'not_found'
  | 'invalid_content'
  | 'unavailable'
  | 'validation'
  | 'conflict'
  | 'closed'
  | 'sold_out'
  | 'duplicate'
  | 'quote_changed'
  | 'policy_unresolved'
  | 'coupon_invalid'
  | 'unauthorized'
  /** Signed in, but the account's role does not allow this action. */
  | 'forbidden'
  | 'unknown';

export interface ServiceError {
  code: ServiceErrorCode;
  /** Safe, user-presentable message. */
  message: string;
  /** Additional user-presentable explanations, e.g. each detected clash. */
  details?: string[];
  /** Field-level validation errors keyed by field path. */
  fieldErrors?: Record<string, string>;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: ServiceError };

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function fail<T = never>(
  code: ServiceErrorCode,
  message: string,
  extra: Pick<ServiceError, 'details' | 'fieldErrors'> = {},
): Result<T> {
  return { ok: false, error: { code, message, ...extra } };
}

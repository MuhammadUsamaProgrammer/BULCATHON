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
  | 'unknown';

export interface ServiceError {
  code: ServiceErrorCode;
  /** Safe, user-presentable message. */
  message: string;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: ServiceError };

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function fail<T = never>(code: ServiceErrorCode, message: string): Result<T> {
  return { ok: false, error: { code, message } };
}

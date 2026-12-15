import type { ServiceErrorCode } from '../src/services/contracts/result';

/** JSON response with no caching; API responses carry personal data. */
export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

const STATUS: Record<ServiceErrorCode, number> = {
  not_found: 404,
  invalid_content: 500,
  unavailable: 503,
  validation: 422,
  conflict: 409,
  closed: 409,
  sold_out: 409,
  duplicate: 409,
  quote_changed: 409,
  policy_unresolved: 422,
  coupon_invalid: 422,
  unauthorized: 401,
  forbidden: 403,
  unknown: 500,
};

export interface ErrorBody {
  code: ServiceErrorCode;
  message: string;
  details?: string[];
  fieldErrors?: Record<string, string>;
}

export function errorResponse(error: ErrorBody, headers: Record<string, string> = {}): Response {
  return json({ ok: false, error }, STATUS[error.code], headers);
}

export function okResponse(data: unknown, status = 200): Response {
  return json({ ok: true, data }, status);
}

/** Thrown inside handlers to end the request with a typed error. */
export class HttpError extends Error {
  constructor(
    public readonly body: ErrorBody,
    /** Extra response headers, such as `Retry-After`. */
    public readonly headers: Record<string, string> = {},
  ) {
    super(body.message);
  }
}

export function httpError(
  code: ServiceErrorCode,
  message: string,
  extra: Pick<ErrorBody, 'details' | 'fieldErrors'> = {},
): HttpError {
  return new HttpError({ code, message, ...extra });
}

export const UNAVAILABLE_MESSAGE =
  'The registration service is temporarily unavailable. Nothing was submitted — please try again shortly.';

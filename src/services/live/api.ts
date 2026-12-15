import { fail, ok, type Result, type ServiceError } from '../contracts/result';

const NETWORK_MESSAGE =
  'We couldn’t reach the registration service. Check your connection and try again — nothing was submitted.';

/** Retries for idempotent reads only: never for submissions or admin decisions. */
const MAX_RETRIES = 2;
const BASE_DELAY_MS = 400;
/** A server asking to wait longer than this is not retried automatically. */
const MAX_RETRY_AFTER_MS = 5_000;
const RETRYABLE_STATUS = new Set([502, 503, 504]);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Delay before retry `attempt` (0-based): exponential backoff with full
 * jitter, or the server's `Retry-After`. `null` means do not retry.
 */
export function retryDelay(
  attempt: number,
  retryAfter: string | null,
  random: () => number = Math.random,
): number | null {
  if (attempt >= MAX_RETRIES) return null;
  if (retryAfter !== null) {
    const seconds = Number(retryAfter);
    if (!Number.isFinite(seconds) || seconds < 0) return null;
    const ms = seconds * 1000;
    return ms <= MAX_RETRY_AFTER_MS ? ms : null;
  }
  return Math.round(random() * BASE_DELAY_MS * 2 ** attempt);
}

/**
 * Calls the BULCATHON API (`/api/*`, same origin) and returns a `Result`.
 * Network failures and unexpected responses become `unavailable` errors.
 * GET requests are retried at most twice on a network error or a 502/503/504,
 * with jittered backoff and respecting `Retry-After`; a rate-limit or quota
 * answer asking for a longer wait is returned at once instead.
 */
export async function apiRequest<T>(
  path: string,
  init: RequestInit & { token?: string | null; timeoutMs?: number } = {},
): Promise<Result<T>> {
  const { token, timeoutMs = 30_000, ...rest } = init;
  const headers = new Headers(rest.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const retryable = (rest.method ?? 'GET').toUpperCase() === 'GET';
  for (let attempt = 0; ; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(path, {
        ...rest,
        headers,
        credentials: 'same-origin',
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      const delay = retryable ? retryDelay(attempt, null) : null;
      if (delay === null) return fail('unavailable', NETWORK_MESSAGE);
      await sleep(delay);
      continue;
    }
    if (retryable && RETRYABLE_STATUS.has(response.status)) {
      const delay = retryDelay(attempt, response.headers.get('Retry-After'));
      if (delay !== null) {
        await sleep(delay);
        continue;
      }
    }
    const body = (await response.json().catch(() => null)) as
      { ok: true; data: T } | { ok: false; error: ServiceError } | null;
    if (!body) {
      return fail(
        'unavailable',
        response.status === 413
          ? 'The upload is too large. Use a payment screenshot of 4 MB or smaller.'
          : NETWORK_MESSAGE,
      );
    }
    return body.ok ? ok(body.data) : { ok: false, error: body.error };
  }
}

export function apiJson<T>(
  path: string,
  method: 'POST' | 'PUT',
  payload: unknown,
  token?: string | null,
): Promise<Result<T>> {
  return apiRequest<T>(path, {
    method,
    token,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

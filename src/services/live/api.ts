import { fail, ok, type Result, type ServiceError } from '../contracts/result';

const NETWORK_MESSAGE =
  'We couldn’t reach the registration service. Check your connection and try again — nothing was submitted.';

/**
 * Calls the BULCATHON API (`/api/*`, same origin) and returns a `Result`.
 * Network failures and unexpected responses become `unavailable` errors.
 */
export async function apiRequest<T>(
  path: string,
  init: RequestInit & { token?: string | null; timeoutMs?: number } = {},
): Promise<Result<T>> {
  const { token, timeoutMs = 30_000, ...rest } = init;
  const headers = new Headers(rest.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(path, {
      ...rest,
      headers,
      credentials: 'same-origin',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    return fail('unavailable', NETWORK_MESSAGE);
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

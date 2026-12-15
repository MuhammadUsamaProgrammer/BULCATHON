import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiJson, apiRequest, retryDelay } from './api';

const unavailable = (headers: Record<string, string> = {}) =>
  new Response(JSON.stringify({ ok: false, error: { code: 'unavailable', message: 'Busy.' } }), {
    status: 503,
    headers,
  });
const success = () => new Response(JSON.stringify({ ok: true, data: 1 }), { status: 200 });

function stubSequence(responses: (() => Response | Promise<Response>)[]) {
  const fetch = vi.fn(async () => {
    const next = responses.shift();
    if (!next) throw new Error('unexpected request');
    return next();
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

describe('API retries', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('backs off exponentially with full jitter, at most twice', () => {
    expect(retryDelay(0, null, () => 1)).toBe(400);
    expect(retryDelay(1, null, () => 1)).toBe(800);
    expect(retryDelay(1, null, () => 0.5)).toBe(400);
    expect(retryDelay(2, null, () => 1)).toBeNull();
  });

  it('respects a short Retry-After and gives up on a long one', () => {
    expect(retryDelay(0, '2')).toBe(2000);
    expect(retryDelay(0, '60')).toBeNull();
    expect(retryDelay(0, 'soon')).toBeNull();
  });

  it('retries a GET after a transient 503 and succeeds', async () => {
    const fetch = stubSequence([() => unavailable({ 'Retry-After': '0' }), success]);
    const result = await apiRequest<number>('/api/public/config');
    expect(result).toEqual({ ok: true, data: 1 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('stops after the bounded number of attempts', async () => {
    const fetch = stubSequence([
      () => unavailable({ 'Retry-After': '0' }),
      () => unavailable({ 'Retry-After': '0' }),
      () => unavailable({ 'Retry-After': '0' }),
    ]);
    const result = await apiRequest('/api/public/config');
    expect(result.ok).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('does not retry when the server asks for a long wait (rate limit or quota)', async () => {
    const fetch = stubSequence([() => unavailable({ 'Retry-After': '60' })]);
    expect((await apiRequest('/api/public/config')).ok).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('never retries a submission or other write', async () => {
    const fetch = stubSequence([() => unavailable({ 'Retry-After': '0' })]);
    expect((await apiJson('/api/coupons/preview', 'POST', {})).ok).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  countAggregation,
  countQuery,
  countReads,
  isQuotaError,
  lastMetrics,
  markCache,
  metered,
  routePattern,
} from './monitor';

describe('request metrics', () => {
  it('logs route patterns without registration IDs, codes or account IDs', () => {
    expect(routePattern('/api/admin/registrations/BULC-ABCD2345/verify')).toBe(
      '/api/admin/registrations/:id/verify',
    );
    expect(routePattern('/api/admin/coupons/EARLY-BIRD/archive')).toBe(
      '/api/admin/coupons/:code/archive',
    );
    expect(routePattern('/api/admin/viewers/abcDEF123')).toBe('/api/admin/viewers/:uid');
    expect(routePattern('/api/public/config/')).toBe('/api/public/config');
  });

  it('recognizes Firestore quota exhaustion', () => {
    expect(isQuotaError({ code: 8, message: 'x' })).toBe(true);
    expect(isQuotaError(new Error('8 RESOURCE_EXHAUSTED: Quota exceeded.'))).toBe(true);
    expect(isQuotaError(new Error('5 NOT_FOUND'))).toBe(false);
    expect(isQuotaError(null)).toBe(false);
  });

  it('estimates reads per request: empty queries bill one, aggregations one per 1,000', async () => {
    await metered(new Request('https://bulcathon.test/api/public/config'), async () => {
      countReads(1);
      countQuery(0);
      countQuery(12);
      countAggregation(0);
      countAggregation(2500);
      markCache('miss');
      return new Response(null, { status: 204 });
    });
    expect(lastMetrics()).toMatchObject({
      route: '/api/public/config',
      method: 'GET',
      status: 204,
      reads: 1 + 1 + 12 + 1 + 3,
      writes: 0,
      cache: 'miss',
    });
  });

  it('keeps concurrent requests’ counters apart', async () => {
    const run = (n: number) =>
      metered(new Request('https://bulcathon.test/api/x'), async () => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        countReads(n);
        return new Response(null, { status: 200 });
      });
    const results: number[] = [];
    await Promise.all([
      run(3).then(() => results.push(lastMetrics()?.reads ?? -1)),
      run(7).then(() => results.push(lastMetrics()?.reads ?? -1)),
    ]);
    expect(results.sort()).toEqual([3, 7]);
  });
});

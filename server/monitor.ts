import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * Lightweight, privacy-safe request metrics, written as one JSON line per API
 * request to the Vercel function logs (never to Firestore).
 *
 * `reads` is the application's own estimate of Firestore document reads: one
 * per document returned, one per single-document get, one per query that
 * returns nothing, and one per 1,000 index entries for a count() aggregation.
 * Actual billed reads can be higher: transaction retries re-read, and
 * aggregations bill by index entries scanned. The Firebase console's usage
 * tab is the source of truth for billing.
 *
 * Only the route pattern, status, timing and counters are logged: no IDs,
 * names, emails, phones, CNICs, tokens, IP addresses or file contents.
 */
export interface RequestMetrics {
  route: string;
  method: string;
  status: number;
  ms: number;
  reads: number;
  writes: number;
  cache?: 'hit' | 'miss' | 'shared';
  rateLimited?: boolean;
  quotaExhausted?: boolean;
}

interface Meter {
  reads: number;
  writes: number;
  cache?: RequestMetrics['cache'];
  rateLimited?: boolean;
  quotaExhausted?: boolean;
}

const storage = new AsyncLocalStorage<Meter>();
let last: RequestMetrics | null = null;

/** Adds estimated document reads to the current request. */
export function countReads(n: number): void {
  const meter = storage.getStore();
  if (meter) meter.reads += Math.max(0, n);
}

/** Estimated reads for a query snapshot: a query that returns nothing still bills one read. */
export function countQuery(size: number): void {
  countReads(Math.max(1, size));
}

/** Estimated reads for a count() aggregation: one per 1,000 index entries, at least one. */
export function countAggregation(count: number): void {
  countReads(Math.max(1, Math.ceil(count / 1000)));
}

export function countWrites(n: number): void {
  const meter = storage.getStore();
  if (meter) meter.writes += Math.max(0, n);
}

export function markCache(cache: NonNullable<RequestMetrics['cache']>): void {
  const meter = storage.getStore();
  if (meter) meter.cache = cache;
}

export function markRateLimited(): void {
  const meter = storage.getStore();
  if (meter) meter.rateLimited = true;
}

export function markQuotaExhausted(): void {
  const meter = storage.getStore();
  if (meter) meter.quotaExhausted = true;
}

/** Route pattern without identifiers (registration IDs, coupon codes, account IDs). */
export function routePattern(pathname: string): string {
  return pathname
    .replace(/\/+$/, '')
    .replace(/BULC-[A-Z2-9]{8}/g, ':id')
    .replace(/^(\/api\/admin\/coupons\/)[A-Z0-9-]{3,24}/, '$1:code')
    .replace(/^(\/api\/admin\/viewers\/)[A-Za-z0-9_-]{1,128}$/, '$1:uid');
}

/** Firestore's quota or rate error (gRPC code 8, RESOURCE_EXHAUSTED). */
export function isQuotaError(error: unknown): boolean {
  const e = error as { code?: unknown; message?: unknown } | null;
  return e?.code === 8 || (typeof e?.message === 'string' && /RESOURCE_EXHAUSTED/.test(e.message));
}

/** Runs one request with a fresh meter and logs its metrics. */
export async function metered(request: Request, run: () => Promise<Response>): Promise<Response> {
  const meter: Meter = { reads: 0, writes: 0 };
  const started = performance.now();
  const response = await storage.run(meter, run);
  const metrics: RequestMetrics = {
    route: routePattern(new URL(request.url).pathname),
    method: request.method,
    status: response.status,
    ms: Math.round(performance.now() - started),
    reads: meter.reads,
    writes: meter.writes,
    ...(meter.cache ? { cache: meter.cache } : {}),
    ...(meter.rateLimited ? { rateLimited: true } : {}),
    ...(meter.quotaExhausted ? { quotaExhausted: true } : {}),
  };
  last = metrics;
  // One metrics line per request in the Vercel function logs.
  // eslint-disable-next-line no-console
  if (process.env.VITEST !== 'true') console.log(JSON.stringify({ t: 'api', ...metrics }));
  return response;
}

/** The most recent request's metrics (tests measure read counts with this). */
export function lastMetrics(): RequestMetrics | null {
  return last;
}

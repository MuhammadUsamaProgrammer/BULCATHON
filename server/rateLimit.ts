import { createHmac } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import type { ServerConfig } from './env';
import { HttpError } from './http';
import { countReads, countWrites, markRateLimited } from './monitor';

/**
 * Fixed-window limits per client network, keyed to a one-way code of the IP
 * address (the address itself is never stored). Counters expire with their
 * window.
 *
 * The limits are sized for a campus: many participants register from one
 * university Wi-Fi address, so they cap floods, not normal use. Every
 * registration still has to pass the full server checks (unique transaction
 * ID, duplicates, capacity), so the limits are an abuse brake, not the
 * correctness control.
 *
 * Two layers:
 * - an in-memory counter per server instance, checked first. It costs no
 *   database operations and turns a flood away before Firestore is touched,
 *   but Vercel runs several short-lived instances, so on its own it is not a
 *   guaranteed cross-instance limit;
 * - the Firestore counter (one read and one write), the cross-instance limit
 *   of record, consulted only when the in-memory layer lets a request through.
 */
export const LIMITS = {
  submit: { max: 40, windowMs: 60 * 60 * 1000 },
  check: { max: 150, windowMs: 60 * 60 * 1000 },
} as const;

const RATE_MESSAGE = 'Too many attempts from your network. Please wait and try again later.';
const MAX_TRACKED = 10_000;
const local = new Map<string, number>();
let localWindowKey = '';

export function clientIp(request: Request): string {
  return (
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
}

function refuse(windowEnd: number, now: number): never {
  markRateLimited();
  const seconds = Math.max(1, Math.ceil((windowEnd - now) / 1000));
  throw new HttpError(
    { code: 'unavailable', message: RATE_MESSAGE },
    { 'Retry-After': String(seconds) },
  );
}

/** Counts this request in the instance's memory; `false` once the limit is passed. */
function allowLocally(id: string, window: number, max: number): boolean {
  const windowKey = String(window);
  if (localWindowKey !== windowKey || local.size > MAX_TRACKED) {
    local.clear();
    localWindowKey = windowKey;
  }
  const count = (local.get(id) ?? 0) + 1;
  local.set(id, count);
  return count <= max;
}

/** Test helper: forgets the in-memory counters. */
export function resetLocalRateLimits(): void {
  local.clear();
}

export async function enforceRateLimit(
  db: Firestore,
  config: ServerConfig,
  request: Request,
  bucket: keyof typeof LIMITS,
  now = Date.now(),
): Promise<void> {
  const { max, windowMs } = LIMITS[bucket];
  const window = Math.floor(now / windowMs);
  const windowEnd = (window + 1) * windowMs;
  const key = createHmac('sha256', config.privateKey)
    .update(`rate:${clientIp(request)}`)
    .digest('hex')
    .slice(0, 32);
  const id = `${bucket}-${window}-${key}`;
  if (!allowLocally(id, window, max)) refuse(windowEnd, now);
  const ref = db.doc(`rateLimits/${id}`);
  const count = await db.runTransaction(async (tx) => {
    const current = ((await tx.get(ref)).data()?.count as number | undefined) ?? 0;
    countReads(1);
    if (current >= max) return current + 1;
    tx.set(ref, { count: current + 1, expiresAt: new Date((window + 2) * windowMs) });
    countWrites(1);
    return current + 1;
  });
  if (count > max) refuse(windowEnd, now);
}

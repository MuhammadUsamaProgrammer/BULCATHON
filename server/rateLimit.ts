import { createHmac } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import type { ServerConfig } from './env';
import { httpError } from './http';

/**
 * Fixed-window limits per client, keyed to a one-way code of the IP address
 * (the address itself is never stored). Counters expire with their window.
 */
export const LIMITS = {
  submit: { max: 8, windowMs: 60 * 60 * 1000 },
  check: { max: 40, windowMs: 60 * 60 * 1000 },
  // Starting a Launchpad file upload: a deck and up to three visuals, with retries.
  upload: { max: 16, windowMs: 60 * 60 * 1000 },
} as const;

export function clientIp(request: Request): string {
  return (
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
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
  const key = createHmac('sha256', config.privateKey)
    .update(`rate:${clientIp(request)}`)
    .digest('hex')
    .slice(0, 32);
  const ref = db.doc(`rateLimits/${bucket}-${window}-${key}`);
  const count = await db.runTransaction(async (tx) => {
    const current = ((await tx.get(ref)).data()?.count as number | undefined) ?? 0;
    if (current >= max) return current + 1;
    tx.set(ref, { count: current + 1, expiresAt: new Date((window + 2) * windowMs) });
    return current + 1;
  });
  if (count > max) {
    throw httpError(
      'unavailable',
      'Too many attempts from your network. Please wait and try again later.',
    );
  }
}

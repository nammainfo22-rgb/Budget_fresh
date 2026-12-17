/**
 * Budget Fresh — login / OTP rate limiting (in-memory, per-process).
 * Brute-force protection: 5 failed login attempts per identifier in 15
 * minutes locks that identifier out; OTP requests are capped at 5/hour.
 * For multi-instance production, replace the Map with Upstash Redis or a
 * Postgres table — the interface (check / recordFailure / reset) stays the same.
 */
export interface RateLimitResult { allowed: boolean; retryAfterSeconds: number; remaining: number }

interface Bucket { count: number; windowStart: number; lockedUntil: number }
const buckets = new Map<string, Bucket>();

const WINDOW_MS = 15 * 60 * 1000;

export function checkRateLimit(key: string, maxAttempts = 5, windowMs = WINDOW_MS): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (bucket && bucket.lockedUntil > now) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.lockedUntil - now) / 1000), remaining: 0 };
  }
  if (!bucket || now - bucket.windowStart > windowMs) {
    buckets.set(key, { count: 0, windowStart: now, lockedUntil: 0 });
    return { allowed: true, retryAfterSeconds: 0, remaining: maxAttempts };
  }
  const remaining = Math.max(0, maxAttempts - bucket.count);
  return { allowed: bucket.count < maxAttempts, retryAfterSeconds: 0, remaining };
}

export function recordFailure(key: string, maxAttempts = 5, lockMs = WINDOW_MS): void {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { count: 0, windowStart: now, lockedUntil: 0 };
  if (now - bucket.windowStart > WINDOW_MS) { bucket.count = 0; bucket.windowStart = now; }
  bucket.count += 1;
  if (bucket.count >= maxAttempts) bucket.lockedUntil = now + lockMs;
  buckets.set(key, bucket);
}

export function resetRateLimit(key: string): void { buckets.delete(key); }

/** Session inactivity: 30 minutes by default (configurable per spec). */
export const SESSION_INACTIVITY_MINUTES = 30;
export function sessionExpired(lastActivityAt: number, inactivityMinutes = SESSION_INACTIVITY_MINUTES): boolean {
  return Date.now() - lastActivityAt > inactivityMinutes * 60 * 1000;
}

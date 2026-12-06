import "server-only";

// In-memory fixed window limiter. Enough for a single-container deployment
// (PRD: no Redis for the MVP). Resets when the process restarts.
const buckets = new Map<string, { count: number; resetAt: number }>();

export function hit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterMs: 0 };
  }
  b.count += 1;
  return { allowed: b.count <= limit, retryAfterMs: b.resetAt - now };
}

export function reset(key: string) {
  buckets.delete(key);
}

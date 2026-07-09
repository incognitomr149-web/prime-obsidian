import { env } from "./env";

// Simple in-memory sliding-window rate limiter (per-IP / per-key).
// Suitable for single-instance deployments. For multi-instance, swap with Redis.
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function rateLimit(
  key: string,
  opts: { max?: number; windowMs?: number } = {},
): { success: boolean; remaining: number; resetAt: number } {
  const max = opts.max ?? env.RATE_LIMIT_MAX;
  const windowMs = opts.windowMs ?? env.RATE_LIMIT_WINDOW_MS;
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt < now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { success: true, remaining: max - 1, resetAt };
  }
  if (existing.count >= max) {
    return { success: false, remaining: 0, resetAt: existing.resetAt };
  }
  existing.count += 1;
  return { success: true, remaining: max - existing.count, resetAt: existing.resetAt };
}

export function rateLimitByIp(req: Request, suffix = "global", opts: { max?: number; windowMs?: number } = {}) {
  const ip = getClientIp(req);
  return rateLimit(`${ip}:${suffix}`, opts);
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

// Periodic cleanup to prevent memory bloat
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of buckets) {
    if (v.resetAt < now) buckets.delete(k);
  }
}, 60_000).unref?.();

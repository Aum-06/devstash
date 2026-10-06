import { NextResponse } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { RATE_LIMITS } from "./constants";
import { logger } from "./logger";

/**
 * Upstash-backed rate limiting for auth endpoints (sliding window).
 *
 * - Works with the serverless/edge-friendly REST client (`Redis.fromEnv()`).
 * - Fails open: when Upstash is unconfigured or errors, requests are allowed
 *   so auth never hard-depends on Redis availability.
 * - Pure helpers (`getClientIpFromHeaders`, `buildRateLimitKey`,
 *   `formatTooManyMessage`, …) are DB- and network-free so Vitest can cover
 *   them without mocks.
 */

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

export type RateLimiterKey =
  | "login"
  | "register"
  | "forgotPassword"
  | "resetPassword"
  | "resendVerification";

/** True when both Upstash env vars are present (otherwise we fail open). */
export function isRateLimitConfigured(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return Boolean(
    env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN,
  );
}

/**
 * Extracts the client IP from request headers. Prefers the left-most entry
 * of `x-forwarded-for` (Vercel / proxies), then `x-real-ip`. Falls back to
 * `"unknown"` so the limiter still keys deterministically.
 */
export function getClientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

/** Convenience wrapper around `getClientIpFromHeaders` for a `Request`. */
export function getClientIp(request: Request): string {
  return getClientIpFromHeaders(request.headers);
}

/**
 * Builds the Upstash identifier for a limiter. Combines IP + normalized
 * email where applicable for tighter per-account limits.
 */
export function buildRateLimitKey(
  prefix: string,
  ip: string,
  email?: string,
): string {
  const normalizedEmail = email?.trim().toLowerCase();
  return normalizedEmail ? `${prefix}:${ip}:${normalizedEmail}` : `${prefix}:${ip}`;
}

/**
 * User-facing 429 message. Minutes when the wait is >= 60s, seconds below.
 * Matches the spec copy: "Too many attempts. Please try again in X minutes."
 */
export function formatTooManyMessage(retryAfterSeconds: number): string {
  const seconds = Math.max(1, Math.ceil(retryAfterSeconds));
  if (seconds >= 60) {
    const minutes = Math.max(1, Math.round(seconds / 60));
    return `Too many attempts. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
  }
  return `Too many attempts. Please try again in ${seconds} second${seconds === 1 ? "" : "s"}.`;
}

/** Seconds until `reset` (an epoch-ms timestamp). Always >= 1. */
export function retryAfterSecondsFromReset(
  reset: number,
  now: number = Date.now(),
): number {
  return Math.max(1, Math.ceil((reset - now) / 1000));
}

// ---------------------------------------------------------------------------
// Upstash singletons (lazy so missing env never throws at import time).
// ---------------------------------------------------------------------------

let redisClient: Redis | null = null;
const limiterCache = new Map<RateLimiterKey, Ratelimit>();

function getRedis(): Redis | null {
  if (!isRateLimitConfigured()) return null;
  if (!redisClient) {
    try {
      redisClient = Redis.fromEnv();
    } catch (error) {
      logger.warn("Rate limiting unavailable (Redis init failed)", error);
      return null;
    }
  }
  return redisClient;
}

function getLimiter(key: RateLimiterKey): Ratelimit | null {
  const cached = limiterCache.get(key);
  if (cached) return cached;
  const redis = getRedis();
  if (!redis) return null;
  try {
    const config = RATE_LIMITS[key];
    const limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(config.maxRequests, config.window),
      prefix: `@upstash/ratelimit:auth:${key}`,
    });
    limiterCache.set(key, limiter);
    return limiter;
  } catch (error) {
    logger.warn(`Rate limiting unavailable (${key} init failed)`, error);
    return null;
  }
}

/**
 * Checks the given limiter for `identifier`. Fails open (`success: true`)
 * when Upstash is unconfigured or errors.
 */
export async function checkRateLimit(
  key: RateLimiterKey,
  identifier: string,
): Promise<RateLimitResult> {
  const limiter = getLimiter(key);
  if (!limiter) {
    return { success: true, limit: 0, remaining: 0, reset: 0 };
  }
  try {
    const { success, limit, remaining, reset } =
      await limiter.limit(identifier);
    return { success, limit, remaining, reset };
  } catch (error) {
    logger.warn(`Rate limit check failed (${key}), failing open`, error);
    return { success: true, limit: 0, remaining: 0, reset: 0 };
  }
}

// ---------------------------------------------------------------------------
// Per-endpoint helpers — thin wrappers so routes stay one-liners.
// ---------------------------------------------------------------------------

export function checkLoginRateLimit(
  ip: string,
  email: string,
): Promise<RateLimitResult> {
  return checkRateLimit("login", buildRateLimitKey("login", ip, email));
}

export function checkRegisterRateLimit(ip: string): Promise<RateLimitResult> {
  return checkRateLimit("register", buildRateLimitKey("register", ip));
}

export function checkForgotPasswordRateLimit(
  ip: string,
): Promise<RateLimitResult> {
  return checkRateLimit(
    "forgotPassword",
    buildRateLimitKey("forgot-password", ip),
  );
}

export function checkResetPasswordRateLimit(
  ip: string,
): Promise<RateLimitResult> {
  return checkRateLimit(
    "resetPassword",
    buildRateLimitKey("reset-password", ip),
  );
}

export function checkResendVerificationRateLimit(
  ip: string,
  email: string,
): Promise<RateLimitResult> {
  return checkRateLimit(
    "resendVerification",
    buildRateLimitKey("resend-verification", ip, email),
  );
}

/**
 * Enforces a rate limit for an API route. Returns a 429 `NextResponse`
 * (with `Retry-After` header) when exceeded, otherwise `null` so the route
 * continues. Fails open when Upstash is unavailable.
 */
export async function enforceRateLimit(
  request: Request,
  key: RateLimiterKey,
  options?: { email?: string; keyPrefix?: string },
): Promise<NextResponse | null> {
  const ip = getClientIp(request);
  const identifier = buildRateLimitKey(
    options?.keyPrefix ?? key,
    ip,
    options?.email,
  );
  const result = await checkRateLimit(key, identifier);
  if (result.success) return null;
  const retryAfterSeconds = retryAfterSecondsFromReset(result.reset);
  return NextResponse.json(
    {
      success: false,
      error: formatTooManyMessage(retryAfterSeconds),
      retryAfterSeconds,
    },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds) },
    },
  );
}

/** Test-only: clears lazy singletons so Vitest can re-init per case. */
export function __resetRateLimitCacheForTests(): void {
  limiterCache.clear();
  redisClient = null;
}

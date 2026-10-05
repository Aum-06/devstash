import { randomBytes } from "crypto";

import {
  VERIFICATION_RESEND_COOLDOWN_SECONDS,
  VERIFICATION_TOKEN_EXPIRY_HOURS,
} from "./constants";

/**
 * Pure helpers for email verification tokens (VerificationToken model).
 * Kept DB-free so Vitest can cover them without Prisma mocks.
 */

export function createVerificationToken(): string {
  return randomBytes(32).toString("hex");
}

export function verificationExpiryDate(
  from: Date = new Date(),
): Date {
  return new Date(
    from.getTime() + VERIFICATION_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000,
  );
}

export function isVerificationTokenExpired(
  expires: Date,
  now: Date = new Date(),
): boolean {
  return expires.getTime() <= now.getTime();
}

/**
 * Cooldown guard for the resend endpoint. VerificationToken has no
 * `createdAt`, so recency is inferred from remaining lifetime: a token
 * created moments ago still has (almost) the full TTL left.
 */
export function isResendRateLimited(
  expires: Date,
  now: Date = new Date(),
): boolean {
  const remainingMs = expires.getTime() - now.getTime();
  if (remainingMs <= 0) return false;
  const fullTtlMs = VERIFICATION_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000;
  const ageMs = fullTtlMs - remainingMs;
  return ageMs < VERIFICATION_RESEND_COOLDOWN_SECONDS * 1000;
}

export function buildVerificationUrl(appUrl: string, token: string): string {
  const base = appUrl.replace(/\/+$/, "");
  return `${base}/verify-email?token=${encodeURIComponent(token)}`;
}

/**
 * Seconds until the resend cooldown lifts for a token expiring at `expires`.
 * Always >= 1 — only call when `isResendRateLimited` is true.
 */
export function resendRetryAfterSeconds(
  expires: Date,
  now: Date = new Date(),
): number {
  const fullTtlMs = VERIFICATION_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000;
  const ageMs = fullTtlMs - (expires.getTime() - now.getTime());
  const remainingMs = VERIFICATION_RESEND_COOLDOWN_SECONDS * 1000 - ageMs;
  return Math.max(1, Math.ceil(remainingMs / 1000));
}

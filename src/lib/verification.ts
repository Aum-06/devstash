import { randomBytes } from "crypto";

import {
  PASSWORD_RESET_REQUEST_COOLDOWN_SECONDS,
  PASSWORD_RESET_TOKEN_EXPIRY_HOURS,
  PASSWORD_RESET_TOKEN_PREFIX,
  VERIFICATION_RESEND_COOLDOWN_SECONDS,
  VERIFICATION_TOKEN_EXPIRY_HOURS,
} from "./constants";

/**
 * Pure helpers for email verification tokens (VerificationToken model).
 * Kept DB-free so Vitest can cover them without Prisma mocks.
 */

/**
 * Kill-switch for the whole email verification system. Enabled unless
 * `EMAIL_VERIFICATION_ENABLED` is explicitly set to "false", "0", or "no"
 * (case-insensitive, trimmed) — e.g. while no Resend domain is verified and
 * test mode can only deliver to the account-owner email.
 *
 * Defaults to enabled when unset so production stays secure. Takes the raw
 * env value as an optional param (default: live `process.env`) so Vitest
 * can cover it without mutating global state.
 */
export function isEmailVerificationEnabled(
  rawValue: string | undefined = process.env.EMAIL_VERIFICATION_ENABLED,
): boolean {
  if (rawValue === undefined) return true;
  return !["false", "0", "no"].includes(rawValue.trim().toLowerCase());
}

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

// ---------------------------------------------------------------------------
// Password reset — same VerificationToken model, namespaced identifier.
// ---------------------------------------------------------------------------

/**
 * Builds the namespaced VerificationToken identifier for a password reset
 * (`password-reset:<email>`). Namespacing keeps reset tokens from clobbering
 * email-verification tokens for the same address — both share the table and
 * both rotate via `deleteMany({ identifier })`.
 */
export function passwordResetIdentifier(email: string): string {
  return `${PASSWORD_RESET_TOKEN_PREFIX}${email.trim().toLowerCase()}`;
}

/**
 * Extracts the account email from a reset identifier. Returns `null` when the
 * identifier is not a password-reset one (e.g. a verification token row).
 */
export function passwordResetEmailFromIdentifier(
  identifier: string,
): string | null {
  if (!identifier.startsWith(PASSWORD_RESET_TOKEN_PREFIX)) return null;
  const email = identifier.slice(PASSWORD_RESET_TOKEN_PREFIX.length);
  return email || null;
}

export function passwordResetExpiryDate(from: Date = new Date()): Date {
  return new Date(
    from.getTime() + PASSWORD_RESET_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000,
  );
}

export function buildPasswordResetUrl(appUrl: string, token: string): string {
  const base = appUrl.replace(/\/+$/, "");
  return `${base}/reset-password?token=${encodeURIComponent(token)}`;
}

/**
 * Cooldown guard for the forgot-password endpoint. Same shape as
 * `isResendRateLimited` but measured against the shorter reset TTL.
 */
export function isPasswordResetRateLimited(
  expires: Date,
  now: Date = new Date(),
): boolean {
  const remainingMs = expires.getTime() - now.getTime();
  if (remainingMs <= 0) return false;
  const fullTtlMs = PASSWORD_RESET_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000;
  const ageMs = fullTtlMs - remainingMs;
  return ageMs < PASSWORD_RESET_REQUEST_COOLDOWN_SECONDS * 1000;
}

/**
 * Seconds until the forgot-password cooldown lifts for a token expiring at
 * `expires`. Always >= 1 — only call when `isPasswordResetRateLimited` is true.
 */
export function passwordResetRetryAfterSeconds(
  expires: Date,
  now: Date = new Date(),
): number {
  const fullTtlMs = PASSWORD_RESET_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000;
  const ageMs = fullTtlMs - (expires.getTime() - now.getTime());
  const remainingMs =
    PASSWORD_RESET_REQUEST_COOLDOWN_SECONDS * 1000 - ageMs;
  return Math.max(1, Math.ceil(remainingMs / 1000));
}

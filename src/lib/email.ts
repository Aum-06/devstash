// Server-only module: import only from API routes / server components —
// it reads RESEND_API_KEY and must never ship to the client.

import { Resend } from "resend";

import { logger } from "./logger";
import { buildPasswordResetUrl, buildVerificationUrl } from "./verification";

const DEFAULT_FROM = "DevStash <onboarding@resend.dev>";

interface SendVerificationEmailInput {
  to: string;
  token: string;
  /** Base URL, e.g. http://localhost:3000 — falls back to NEXT_PUBLIC_APP_URL. */
  appUrl?: string;
}

interface SendVerificationEmailResult {
  success: boolean;
  error?: string;
}

interface SendPasswordResetEmailInput {
  to: string;
  token: string;
  /** Base URL, e.g. http://localhost:3000 — falls back to NEXT_PUBLIC_APP_URL. */
  appUrl?: string;
}

type SendPasswordResetEmailResult = SendVerificationEmailResult;

/**
 * Server-only Resend sender for the register verification link.
 * Returns a `{ success }` result instead of throwing so the register
 * route can still create the account when email delivery fails.
 */
export async function sendVerificationEmail({
  to,
  token,
  appUrl,
}: SendVerificationEmailInput): Promise<SendVerificationEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    logger.error("RESEND_API_KEY is not set — skipping verification email");
    return { success: false, error: "Email service is not configured" };
  }

  const baseUrl =
    appUrl ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const verifyUrl = buildVerificationUrl(baseUrl, token);
  const from = process.env.EMAIL_FROM ?? DEFAULT_FROM;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      subject: "Verify your DevStash email",
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2>Verify your DevStash email</h2>
          <p>Click the link below to verify your email address and finish creating your account. This link expires in 24 hours.</p>
          <p><a href="${verifyUrl}">Verify my email</a></p>
          <p style="color: #666; font-size: 12px;">If you didn't create a DevStash account, you can ignore this email.</p>
        </div>
      `.trim(),
    });

    if (error) {
      logger.error("Resend failed to send verification email", error);
      return { success: false, error: "Failed to send verification email" };
    }

    return { success: true };
  } catch (error) {
    logger.error("Resend threw while sending verification email", error);
    return { success: false, error: "Failed to send verification email" };
  }
}

/**
 * Server-only Resend sender for the forgot-password reset link.
 * Returns a `{ success }` result instead of throwing so the route can decide
 * how to respond when delivery fails (token is dropped, like verification).
 */
export async function sendPasswordResetEmail({
  to,
  token,
  appUrl,
}: SendPasswordResetEmailInput): Promise<SendPasswordResetEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    logger.error("RESEND_API_KEY is not set — skipping password reset email");
    return { success: false, error: "Email service is not configured" };
  }

  const baseUrl =
    appUrl ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const resetUrl = buildPasswordResetUrl(baseUrl, token);
  const from = process.env.EMAIL_FROM ?? DEFAULT_FROM;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      subject: "Reset your DevStash password",
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2>Reset your DevStash password</h2>
          <p>Click the link below to set a new password. This link expires in 1 hour and can only be used once.</p>
          <p><a href="${resetUrl}">Reset my password</a></p>
          <p style="color: #666; font-size: 12px;">If you didn't request a password reset, you can ignore this email.</p>
        </div>
      `.trim(),
    });

    if (error) {
      logger.error("Resend failed to send password reset email", error);
      return { success: false, error: "Failed to send password reset email" };
    }

    return { success: true };
  } catch (error) {
    logger.error("Resend threw while sending password reset email", error);
    return { success: false, error: "Failed to send password reset email" };
  }
}

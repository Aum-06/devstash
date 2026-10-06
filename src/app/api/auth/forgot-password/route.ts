import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import { sendPasswordResetEmail } from "@/lib/email";
import {
  createVerificationToken,
  isPasswordResetRateLimited,
  passwordResetExpiryDate,
  passwordResetIdentifier,
  passwordResetRetryAfterSeconds,
} from "@/lib/verification";

interface ForgotPasswordBody {
  email?: unknown;
}

/**
 * POST /api/auth/forgot-password — request a password reset link.
 * Body: { email }. Always 200 with a generic message unless the request is
 * invalid (400) or rate-limited (429), so account existence is not leaked.
 *
 * The reset token lives in the existing VerificationToken model under a
 * namespaced identifier (`password-reset:<email>`, 1h expiry) so it never
 * clobbers email-verification tokens. Works regardless of
 * EMAIL_VERIFICATION_ENABLED and for OAuth-only accounts (lets them set a
 * password).
 */
export async function POST(request: Request) {
  let body: ForgotPasswordBody;
  try {
    body = (await request.json()) as ForgotPasswordBody;
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body" },
      { status: 400 },
    );
  }

  const { email } = body;
  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return NextResponse.json(
      { success: false, error: "Valid email is required" },
      { status: 400 },
    );
  }
  const normalizedEmail = email.trim().toLowerCase();
  const identifier = passwordResetIdentifier(normalizedEmail);

  // Upstash rate limit: 3 requests/hour per IP (fails open when unconfigured).
  // Runs before the user lookup so missing accounts count too (no enumeration).
  const limited = await enforceRateLimit(request, "forgotPassword");
  if (limited) return limited;

  try {
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    // Generic response for missing accounts — the UI shows the same
    // "check your inbox" copy either way.
    if (!user) {
      return NextResponse.json(
        {
          success: true,
          message:
            "If an account exists for this email, a reset link is on its way",
        },
        { status: 200 },
      );
    }

    const existing = await prisma.verificationToken.findMany({
      where: { identifier },
      select: { token: true, expires: true },
      orderBy: { expires: "desc" },
    });
    const latest = existing[0];
    if (latest && isPasswordResetRateLimited(latest.expires)) {
      const retryAfterSeconds = passwordResetRetryAfterSeconds(latest.expires);
      return NextResponse.json(
        {
          success: false,
          error: `Please wait ${retryAfterSeconds} seconds before requesting another email`,
          retryAfterSeconds,
        },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfterSeconds) },
        },
      );
    }

    const token = createVerificationToken();
    await prisma.verificationToken.deleteMany({
      where: { identifier },
    });
    await prisma.verificationToken.create({
      data: {
        identifier,
        token,
        expires: passwordResetExpiryDate(),
      },
    });

    let appUrl: string | undefined;
    try {
      appUrl = new URL(request.url).origin;
    } catch {
      appUrl = undefined;
    }
    const { success: emailSent } = await sendPasswordResetEmail({
      to: normalizedEmail,
      token,
      appUrl,
    });
    if (!emailSent) {
      // No email went out — drop the token so the next request isn't
      // cooldown-blocked by an undelivered email.
      await prisma.verificationToken.deleteMany({
        where: { identifier },
      });
      return NextResponse.json(
        {
          success: false,
          error: "Failed to send password reset email — try again shortly",
        },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message:
          "If an account exists for this email, a reset link is on its way",
      },
      { status: 200 },
    );
  } catch (error) {
    logger.error("Forgot password failed", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}

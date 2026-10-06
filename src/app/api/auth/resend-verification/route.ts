import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import { sendVerificationEmail } from "@/lib/email";
import {
  createVerificationToken,
  isEmailVerificationEnabled,
  isResendRateLimited,
  resendRetryAfterSeconds,
  verificationExpiryDate,
} from "@/lib/verification";

interface ResendBody {
  email?: unknown;
}

/**
 * POST /api/auth/resend-verification — re-send the verification link.
 * Body: { email }. Always 200 with a generic message unless the request is
 * invalid (400) or rate-limited (429), so account existence is not leaked
 * beyond what /api/auth/register already reveals via 409.
 */
export async function POST(request: Request) {
  let body: ResendBody;
  try {
    body = (await request.json()) as ResendBody;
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

  // Verification disabled: no email can or needs to be sent. Surface a clear
  // error (rather than the generic "check your inbox") — the account, if it
  // exists, is already usable for sign-in.
  if (!isEmailVerificationEnabled()) {
    return NextResponse.json(
      { success: false, error: "Email verification is currently disabled" },
      { status: 400 },
    );
  }

  try {
    // Upstash rate limit: 3 resends/15min per IP + email (fails open when
    // unconfigured). Runs before the user lookup so missing accounts count
    // too (no enumeration beyond what register's 409 already reveals).
    const limited = await enforceRateLimit(request, "resendVerification", {
      email: normalizedEmail,
    });
    if (limited) return limited;

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, emailVerified: true, password: true },
    });
    // Generic response for missing accounts and already-verified users —
    // the UI shows the same "check your inbox" copy either way.
    if (!user || user.emailVerified) {
      return NextResponse.json(
        {
          success: true,
          message: "If an unverified account exists for this email, a new link is on its way",
        },
        { status: 200 },
      );
    }
    // OAuth-only accounts have no password to gate — nothing to verify for.
    if (!user.password) {
      return NextResponse.json(
        {
          success: true,
          message: "If an unverified account exists for this email, a new link is on its way",
        },
        { status: 200 },
      );
    }

    const existing = await prisma.verificationToken.findMany({
      where: { identifier: normalizedEmail },
      select: { token: true, expires: true },
      orderBy: { expires: "desc" },
    });
    const latest = existing[0];
    if (latest && isResendRateLimited(latest.expires)) {
      const retryAfterSeconds = resendRetryAfterSeconds(latest.expires);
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
      where: { identifier: normalizedEmail },
    });
    await prisma.verificationToken.create({
      data: {
        identifier: normalizedEmail,
        token,
        expires: verificationExpiryDate(),
      },
    });

    let appUrl: string | undefined;
    try {
      appUrl = new URL(request.url).origin;
    } catch {
      appUrl = undefined;
    }
    const { success: emailSent } = await sendVerificationEmail({
      to: normalizedEmail,
      token,
      appUrl,
    });
    if (!emailSent) {
      // Same as register: no email went out, so drop the token — the next
      // resend must not be cooldown-blocked by an undelivered email.
      await prisma.verificationToken.deleteMany({
        where: { identifier: normalizedEmail },
      });
      return NextResponse.json(
        { success: false, error: "Failed to send verification email — try again shortly" },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "If an unverified account exists for this email, a new link is on its way",
      },
      { status: 200 },
    );
  } catch (error) {
    logger.error("Resend verification failed", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}

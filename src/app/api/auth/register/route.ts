import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { BCRYPT_ROUNDS } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import { sendVerificationEmail } from "@/lib/email";
import {
  createVerificationToken,
  isEmailVerificationEnabled,
  verificationExpiryDate,
} from "@/lib/verification";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

interface RegisterBody {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  confirmPassword?: unknown;
}

function isValidEmail(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
  );
}

/**
 * POST /api/auth/register — email/password sign-up.
 * Body: { name?, email, password, confirmPassword }
 * 201 { success, user, emailSent } · 400 validation · 409 exists · 500 internal.
 * Creates the user unverified, stores a single-use VerificationToken, and
 * emails the click-through link via Resend. Email delivery failure does not
 * fail registration — the client can offer a resend instead.
 *
 * When `EMAIL_VERIFICATION_ENABLED` is disabled, the user is created already
 * verified (`emailVerified: now`) and no token is stored nor email sent —
 * the response carries `verificationDisabled: true` so the client can skip
 * the /check-email detour and go straight to sign-in.
 */
export async function POST(request: Request) {
  let body: RegisterBody;
  try {
    body = (await request.json()) as RegisterBody;
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body" },
      { status: 400 },
    );
  }

  const { name, email, password, confirmPassword } = body;

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { success: false, error: "Valid email is required" },
      { status: 400 },
    );
  }
  if (
    typeof password !== "string" ||
    password.length < MIN_PASSWORD_LENGTH ||
    password.length > MAX_PASSWORD_LENGTH
  ) {
    return NextResponse.json(
      {
        success: false,
        error: `Password must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_LENGTH} characters`,
      },
      { status: 400 },
    );
  }
  if (password !== confirmPassword) {
    return NextResponse.json(
      { success: false, error: "Passwords do not match" },
      { status: 400 },
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  const trimmedName =
    typeof name === "string" && name.trim() ? name.trim() : null;

  // Upstash rate limit: 3 registrations/hour per IP (fails open when unconfigured).
  const limited = await enforceRateLimit(request, "register");
  if (limited) return limited;

  try {
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { success: false, error: "User already exists" },
        { status: 409 },
      );
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        name: trimmedName,
        password: hashedPassword,
        // Verification disabled: mark verified up front so the account can
        // sign in immediately and stays valid when verification is re-enabled.
        ...(isEmailVerificationEnabled() ? {} : { emailVerified: new Date() }),
      },
      select: { id: true, email: true, name: true },
    });

    if (!isEmailVerificationEnabled()) {
      return NextResponse.json(
        { success: true, user, verificationDisabled: true },
        { status: 201 },
      );
    }

    // Single-use verification token (identifier = email, ~24h expiry).
    // Old tokens for this email are replaced so only the latest link works.
    const token = createVerificationToken();
    try {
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
    } catch (error) {
      logger.error("Failed to create verification token", error);
      return NextResponse.json(
        { success: false, error: "Internal server error" },
        { status: 500 },
      );
    }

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
      // No email went out — drop the token so the resend endpoint isn't
      // cooldown-blocked by a token whose email never arrived.
      try {
        await prisma.verificationToken.deleteMany({
          where: { identifier: normalizedEmail },
        });
      } catch (error) {
        logger.error("Failed to clean up unsent verification token", error);
      }
    }

    return NextResponse.json({ success: true, user, emailSent }, { status: 201 });
  } catch (error) {
    logger.error("Registration failed", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}

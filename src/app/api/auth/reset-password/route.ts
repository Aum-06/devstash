import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { BCRYPT_ROUNDS } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  isVerificationTokenExpired,
  passwordResetEmailFromIdentifier,
} from "@/lib/verification";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

interface ResetPasswordBody {
  token?: unknown;
  password?: unknown;
  confirmPassword?: unknown;
}

/**
 * POST /api/auth/reset-password — consume a reset token and set a new password.
 * Body: { token, password, confirmPassword }.
 * 200 { success } · 400 invalid/expired/validation · 500 internal.
 */
export async function POST(request: Request) {
  let body: ResetPasswordBody;
  try {
    body = (await request.json()) as ResetPasswordBody;
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body" },
      { status: 400 },
    );
  }

  const { token, password, confirmPassword } = body;

  if (typeof token !== "string" || !token) {
    return NextResponse.json(
      { success: false, error: "Reset token is required" },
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

  try {
    // Upstash rate limit: 5 attempts/15min per IP (fails open when
    // unconfigured). Runs before the token lookup so invalid-token probes
    // count too.
    const limited = await enforceRateLimit(request, "resetPassword");
    if (limited) return limited;

    // NOTE: no interactive `$transaction` here on purpose — same reason as
    // verify-email (Neon pooler, pgbouncer transaction mode → P2028).
    // Atomicity comes from the conditional `deleteMany` below.
    const stored = await prisma.verificationToken.findUnique({
      where: { token },
    });
    if (!stored) {
      return NextResponse.json(
        {
          success: false,
          error: "This reset link is invalid or has already been used",
        },
        { status: 400 },
      );
    }
    // Only password-reset tokens are consumable here — a verification token
    // pasted into this endpoint must not verify the email nor reset anything.
    const accountEmail = passwordResetEmailFromIdentifier(stored.identifier);
    if (!accountEmail) {
      return NextResponse.json(
        {
          success: false,
          error: "This reset link is invalid or has already been used",
        },
        { status: 400 },
      );
    }
    if (isVerificationTokenExpired(stored.expires)) {
      await prisma.verificationToken.deleteMany({ where: { token } });
      return NextResponse.json(
        {
          success: false,
          error: "This reset link has expired — request a new one below",
          expired: true,
        },
        { status: 400 },
      );
    }

    // Atomic consume gate: whoever deletes the still-valid token first wins;
    // a concurrent duplicate gets count 0 and lands on "already been used".
    const consumed = await prisma.verificationToken.deleteMany({
      where: { token, expires: { gt: new Date() } },
    });
    if (consumed.count === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "This reset link is invalid or has already been used",
        },
        { status: 400 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: accountEmail },
      select: { id: true },
    });
    if (!user) {
      return NextResponse.json(
        { success: false, error: "No account found for this reset link" },
        { status: 400 },
      );
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });
    // Sweep any stale sibling tokens for this email.
    await prisma.verificationToken.deleteMany({
      where: { identifier: stored.identifier },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    logger.error("Password reset failed", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}

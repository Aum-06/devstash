import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import {
  isEmailVerificationEnabled,
  isVerificationTokenExpired,
} from "@/lib/verification";

/**
 * GET /api/auth/verify-email?token=…
 * Validates the single-use token, sets `User.emailVerified`, consumes the
 * token. 200 { success } · 400 invalid/expired · 500 internal.
 */
export async function GET(request: Request) {
  let token: string | null = null;
  try {
    token = new URL(request.url).searchParams.get("token");
  } catch {
    token = null;
  }
  if (!token) {
    return NextResponse.json(
      { success: false, error: "Verification token is required" },
      { status: 400 },
    );
  }

  // Verification disabled: no tokens exist — fail fast with a clear message
  // instead of the misleading "invalid or already used".
  if (!isEmailVerificationEnabled()) {
    return NextResponse.json(
      { success: false, error: "Email verification is currently disabled" },
      { status: 400 },
    );
  }

  try {
    // NOTE: no interactive `$transaction` here on purpose. The app connects
    // via the Neon pooler (pgbouncer transaction mode, no session affinity),
    // so Prisma cannot start one (P2028). Atomicity comes from the
    // conditional `deleteMany` below instead: only one concurrent request
    // can consume a given token.
    const stored = await prisma.verificationToken.findUnique({
      where: { token },
    });
    if (!stored) {
      return NextResponse.json(
        { success: false, error: "This verification link is invalid or has already been used" },
        { status: 400 },
      );
    }
    if (isVerificationTokenExpired(stored.expires)) {
      await prisma.verificationToken.deleteMany({ where: { token } });
      return NextResponse.json(
        { success: false, error: "This verification link has expired — request a new one below", expired: true },
        { status: 400 },
      );
    }

    // Atomic consume gate: whoever deletes the still-valid token first wins;
    // a concurrent duplicate gets count 0 and lands on "already been used".
    // (If the token crosses expiry between the read and this delete, it also
    // yields 0 and the same benign message — a millisecond-wide edge.)
    const consumed = await prisma.verificationToken.deleteMany({
      where: { token, expires: { gt: new Date() } },
    });
    if (consumed.count === 0) {
      return NextResponse.json(
        { success: false, error: "This verification link is invalid or has already been used" },
        { status: 400 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: stored.identifier },
      select: { id: true, emailVerified: true },
    });
    if (!user) {
      return NextResponse.json(
        { success: false, error: "No account found for this verification link" },
        { status: 400 },
      );
    }

    if (!user.emailVerified) {
      await prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: new Date() },
      });
    }
    // Sweep any stale sibling tokens for this email.
    await prisma.verificationToken.deleteMany({
      where: { identifier: stored.identifier },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    logger.error("Email verification failed", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}

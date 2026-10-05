import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

interface DeleteAccountBody {
  email?: unknown;
}

/**
 * DELETE /api/profile/delete-account — permanently delete the signed-in user.
 * Body: { email } must match the account email (typed confirmation).
 * Cascades to items, collections, accounts, and sessions via the schema.
 * 200 { success } · 400 mismatch · 401 unauthenticated · 404 missing · 500 internal.
 */
export async function DELETE(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json(
      { success: false, error: "Not authenticated" },
      { status: 401 },
    );
  }

  let body: DeleteAccountBody;
  try {
    body = (await request.json()) as DeleteAccountBody;
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body" },
      { status: 400 },
    );
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Account not found" },
        { status: 404 },
      );
    }

    const confirmation =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (confirmation !== user.email.toLowerCase()) {
      return NextResponse.json(
        { success: false, error: "Confirmation email does not match" },
        { status: 400 },
      );
    }

    await prisma.user.delete({ where: { id: userId } });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    logger.error("Delete account failed", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}

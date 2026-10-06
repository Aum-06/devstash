import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { getItemDetail } from "@/lib/db/items";
import { logger } from "@/lib/logger";

interface ItemDetailRouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/items/[id] — full detail for one item (powers the item drawer).
 * 200 { success, item } · 401 unauthenticated · 404 not found (or not yours).
 * Per-user scoped via getItemDetail, so one user can never open another's item.
 */
export async function GET(_request: Request, { params }: ItemDetailRouteParams) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json(
      { success: false, error: "Not authenticated" },
      { status: 401 },
    );
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json(
      { success: false, error: "Item id is required" },
      { status: 400 },
    );
  }

  try {
    const item = await getItemDetail(userId, id);
    if (!item) {
      return NextResponse.json(
        { success: false, error: "Item not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ success: true, item });
  } catch (error) {
    logger.error("Failed to fetch item detail", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}

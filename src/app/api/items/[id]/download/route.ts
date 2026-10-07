import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { getItemDetail } from "@/lib/db/items";
import { extractR2Key } from "@/lib/file-upload";
import { getFromR2 } from "@/lib/r2";
import { logger } from "@/lib/logger";

interface DownloadRouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/items/[id]/download — proxy one R2-backed file through the app.
 * Same-origin proxy: avoids CORS issues, enforces ownership (per-user scoped
 * lookup), and works with a private bucket. Defaults to an `attachment`
 * download; `?disposition=inline` renders in-browser (image preview).
 * 200 file bytes · 401 unauthenticated · 404 not found (or not yours, no file
 * attached, or object missing in R2).
 */
export async function GET(request: Request, { params }: DownloadRouteParams) {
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
    if (!item || !item.fileUrl) {
      return NextResponse.json(
        { success: false, error: "Item not found" },
        { status: 404 },
      );
    }

    const key = extractR2Key(item.fileUrl, process.env.R2_PUBLIC_URL);
    if (!key) {
      return NextResponse.json(
        { success: false, error: "Item not found" },
        { status: 404 },
      );
    }

    let object;
    try {
      object = await getFromR2(key);
    } catch (error) {
      if (error instanceof Error && error.message === "R2_NOT_FOUND") {
        return NextResponse.json(
          { success: false, error: "Item not found" },
          { status: 404 },
        );
      }
      throw error;
    }

    const { searchParams } = new URL(request.url);
    const disposition =
      searchParams.get("disposition") === "inline" ? "inline" : "attachment";
    const rawName = item.fileName ?? key.split("/").pop() ?? "download";
    const fileName = rawName.replace(/["\r\n]/g, "");
    const headers = new Headers();
    headers.set("Content-Type", object.contentType ?? "application/octet-stream");
    headers.set(
      "Content-Disposition",
      `${disposition}; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    );
    if (object.contentLength !== null) {
      headers.set("Content-Length", String(object.contentLength));
    }
    headers.set("Cache-Control", "private, max-age=3600");

    return new Response(object.body as BodyInit, { headers });
  } catch (error) {
    logger.error("Failed to download item file", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}

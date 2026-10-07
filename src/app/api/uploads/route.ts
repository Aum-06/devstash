import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  buildR2Key,
  validateUploadFile,
  type UploadKind,
} from "@/lib/file-upload";
import { isR2Configured, uploadToR2 } from "@/lib/r2";
import { logger } from "@/lib/logger";

/**
 * POST /api/uploads — store one file/image in Cloudflare R2.
 * Multipart body: `file` (the blob) + `kind` (`file` | `image`).
 * 200 { success, key, fileName, fileSize, mimeType } · 400 invalid ·
 * 401 unauthenticated · 500 R2 misconfigured/failure. The returned `key`
 * goes into the create-item payload as `fileUrl` — the item row owns it.
 */
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json(
      { success: false, error: "Not authenticated" },
      { status: 401 },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: "Expected multipart form data" },
      { status: 400 },
    );
  }

  const kindRaw = form.get("kind");
  const kind: UploadKind | null =
    kindRaw === "image" ? "image" : kindRaw === "file" ? "file" : null;
  if (!kind) {
    return NextResponse.json(
      { success: false, error: "Upload kind must be file or image" },
      { status: 400 },
    );
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { success: false, error: "No file provided" },
      { status: 400 },
    );
  }

  const validation = validateUploadFile(
    { name: file.name, size: file.size, type: file.type },
    kind,
  );
  if (!validation.ok) {
    return NextResponse.json(
      { success: false, error: validation.error },
      { status: 400 },
    );
  }

  if (!isR2Configured()) {
    logger.error("Upload rejected: R2 is not configured");
    return NextResponse.json(
      { success: false, error: "File uploads are not configured" },
      { status: 500 },
    );
  }

  const key = buildR2Key(userId, file.name);
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    await uploadToR2(key, bytes, file.type || "application/octet-stream");
  } catch (error) {
    logger.error("R2 upload failed", error);
    return NextResponse.json(
      { success: false, error: "Couldn't upload file" },
      { status: 500 },
    );
  }

  return NextResponse.json({
    success: true,
    key,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type || null,
  });
}

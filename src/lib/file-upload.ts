/**
 * File/image upload constraints + validation for Cloudflare R2.
 * Pure helpers (no I/O) so they stay unit-testable — the R2 client lives in
 * `src/lib/r2.ts` and the HTTP layer in `src/app/api/uploads/route.ts`.
 * Limits mirror `context/features/file-image-spec.md`.
 */

export const IMAGE_MAX_BYTES: number = 5 * 1024 * 1024;
export const FILE_MAX_BYTES: number = 10 * 1024 * 1024;

export const IMAGE_EXTENSIONS = [
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".svg",
] as const;

export const FILE_EXTENSIONS = [
  ".pdf",
  ".txt",
  ".md",
  ".json",
  ".yaml",
  ".yml",
  ".xml",
  ".csv",
  ".toml",
  ".ini",
] as const;

/** Allowed MIME types per the spec. */
export const IMAGE_MIME_TYPES: ReadonlySet<string> = new Set([
  "image/png",
  "image/jpeg",
  // Tolerated browser alias for `.jpg` (not in the spec, same bytes).
  "image/jpg",
  "image/gif",
  "image/webp",
  "image/svg+xml",
]);

export const FILE_MIME_TYPES: ReadonlySet<string> = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "application/json",
  "application/x-yaml",
  "text/yaml",
  // Tolerated alias some browsers send for `.yaml`/`.yml` (same content).
  "application/yaml",
  "application/xml",
  "text/xml",
  "text/csv",
  "application/toml",
]);

export type UploadKind = "file" | "image";

export interface UploadFileInfo {
  name: string;
  size: number;
  type: string;
}

export type FileValidationResult =
  | { ok: true }
  | { ok: false; error: string };

/** Lowercase extension with leading dot (`""` when none). */
export function getFileExtension(fileName: string): string {
  const base = fileName.split("/").pop() ?? fileName;
  const dot = base.lastIndexOf(".");
  if (dot <= 0 || dot === base.length - 1) return "";
  return base.slice(dot).toLowerCase();
}

export function getMaxBytes(kind: UploadKind): number {
  return kind === "image" ? IMAGE_MAX_BYTES : FILE_MAX_BYTES;
}

function getAllowedExtensions(kind: UploadKind): readonly string[] {
  return kind === "image" ? IMAGE_EXTENSIONS : FILE_EXTENSIONS;
}

/**
 * Validate one picked file against the spec constraints (size, extension,
 * MIME). Empty `type` (unknown to the OS/browser) passes the MIME check so
 * e.g. `.toml` isn't rejected — extension + size still apply.
 */
export function validateUploadFile(
  file: UploadFileInfo,
  kind: UploadKind,
): FileValidationResult {
  if (!file.name) {
    return { ok: false, error: "File name is missing" };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, error: "File is empty" };
  }
  const maxBytes = getMaxBytes(kind);
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      ok: false,
      error: `File exceeds the ${maxMb} MB limit for ${kind === "image" ? "images" : "files"}`,
    };
  }
  const extension = getFileExtension(file.name);
  if (!getAllowedExtensions(kind).includes(extension)) {
    return {
      ok: false,
      error: `${extension || "This"} file type is not supported for ${kind === "image" ? "images" : "files"}`,
    };
  }
  const mime = file.type.trim().toLowerCase();
  if (mime !== "" && mime !== "application/octet-stream") {
    const allowed = kind === "image" ? IMAGE_MIME_TYPES : FILE_MIME_TYPES;
    if (!allowed.has(mime)) {
      return {
        ok: false,
        error: `Files of type "${file.type}" are not supported`,
      };
    }
  }
  return { ok: true };
}

/**
 * Build a per-user R2 object key: `<userId>/<random>.<ext>`. The random
 * segment keeps keys unguessable and collision-free; `randomId` exists only
 * so tests stay deterministic.
 */
export function buildR2Key(
  userId: string,
  fileName: string,
  randomId: string = crypto.randomUUID(),
): string {
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, "_") || "unknown";
  const safeRandom = randomId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "id";
  return `${safeUser}/${safeRandom}${getFileExtension(fileName)}`;
}

/**
 * Resolve the R2 object key from a stored `Item.fileUrl`. Accepts a raw key
 * (`user/abc.png`), a public-bucket URL (`<R2_PUBLIC_URL>/user/abc.png`), or
 * any other http(s) URL (falls back to its pathname). Returns `null` when no
 * usable key remains.
 */
export function extractR2Key(
  fileUrl: string | null | undefined,
  publicBaseUrl?: string,
): string | null {
  if (!fileUrl) return null;
  const trimmed = fileUrl.trim();
  if (trimmed === "") return null;
  if (publicBaseUrl) {
    const base = publicBaseUrl.trim().replace(/\/+$/, "");
    if (base !== "" && trimmed.startsWith(`${base}/`)) {
      const rest = trimmed.slice(base.length + 1).trim();
      return rest === "" ? null : rest;
    }
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    try {
      const pathname = new URL(trimmed).pathname.replace(/^\/+/, "");
      return pathname === "" ? null : pathname;
    } catch {
      return null;
    }
  }
  const key = trimmed.replace(/^\/+/, "");
  return key === "" ? null : key;
}

/** `1024` → `"1.0 KB"`. Shared by the upload UI and (via copy) the drawer. */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${Math.floor(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Cloudflare R2 client (S3-compatible). Server-only — never import from client
 * components. Configuration comes from `.env` (`R2_ACCOUNT_ID`,
 * `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`); `R2_PUBLIC_URL`
 * is optional and only used to build public links.
 */

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

function readEnv(name: string): string | null {
  const value = process.env[name]?.trim();
  return value === undefined || value === "" ? null : value;
}

/** True when every variable needed for R2 I/O is present. */
export function isR2Configured(): boolean {
  return (
    readEnv("R2_ACCOUNT_ID") !== null &&
    readEnv("R2_ACCESS_KEY_ID") !== null &&
    readEnv("R2_SECRET_ACCESS_KEY") !== null &&
    readEnv("R2_BUCKET_NAME") !== null
  );
}

export function getR2Bucket(): string | null {
  return readEnv("R2_BUCKET_NAME");
}

export function getR2PublicBaseUrl(): string | null {
  const raw = readEnv("R2_PUBLIC_URL");
  return raw === null ? null : raw.replace(/\/+$/, "");
}

let cachedClient: S3Client | null = null;

function getR2Client(): S3Client {
  if (cachedClient) return cachedClient;
  const accountId = readEnv("R2_ACCOUNT_ID");
  const accessKeyId = readEnv("R2_ACCESS_KEY_ID");
  const secretAccessKey = readEnv("R2_SECRET_ACCESS_KEY");
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("R2 is not configured");
  }
  cachedClient = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
  return cachedClient;
}

/** Public link for a key when `R2_PUBLIC_URL` is set, otherwise `null`. */
export function buildPublicFileUrl(key: string): string | null {
  const base = getR2PublicBaseUrl();
  return base === null ? null : `${base}/${key.replace(/^\/+/, "")}`;
}

export interface R2Object {
  /** Raw SDK body — the download route streams it into a `Response`. */
  body: unknown;
  contentType: string | null;
  contentLength: number | null;
}

/** Store one uploaded file. Throws when R2 is unconfigured or S3 errors. */
export async function uploadToR2(
  key: string,
  body: Uint8Array,
  contentType: string,
): Promise<void> {
  const bucket = getR2Bucket();
  if (!bucket) throw new Error("R2 is not configured");
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

/** Best-effort delete — callers decide whether a failure is fatal. */
export async function deleteFromR2(key: string): Promise<void> {
  const bucket = getR2Bucket();
  if (!bucket) throw new Error("R2 is not configured");
  await getR2Client().send(
    new DeleteObjectCommand({ Bucket: bucket, Key: key }),
  );
}

/** Fetch one object. Throws `R2_NOT_FOUND` when the key doesn't exist. */
export async function getFromR2(key: string): Promise<R2Object> {
  const bucket = getR2Bucket();
  if (!bucket) throw new Error("R2 is not configured");
  try {
    const output = await getR2Client().send(
      new GetObjectCommand({ Bucket: bucket, Key: key }),
    );
    const contentLength =
      typeof output.ContentLength === "number" ? output.ContentLength : null;
    return {
      body: output.Body,
      contentType: output.ContentType ?? null,
      contentLength,
    };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "name" in error &&
      (error as { name: unknown }).name === "NoSuchKey"
    ) {
      throw new Error("R2_NOT_FOUND");
    }
    throw error;
  }
}

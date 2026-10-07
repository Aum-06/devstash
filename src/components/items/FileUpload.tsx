"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FileText, ImagePlus, Loader2, UploadCloud, X } from "lucide-react";

import {
  FILE_EXTENSIONS,
  formatFileSize,
  getMaxBytes,
  IMAGE_EXTENSIONS,
  validateUploadFile,
  type UploadKind,
} from "@/lib/file-upload";
import { logger } from "@/lib/logger";
import { cn } from "@/lib/utils";

/** One completed R2 upload — becomes the create-item `fileUrl`/`fileName`/`fileSize`. */
export interface UploadedFile {
  key: string;
  fileName: string;
  fileSize: number;
  mimeType: string | null;
}

interface FileUploadProps {
  kind: UploadKind;
  value: UploadedFile | null;
  onUploaded: (file: UploadedFile) => void;
  onClear: () => void;
  disabled?: boolean;
}

function acceptForKind(kind: UploadKind): string {
  const extensions = kind === "image" ? IMAGE_EXTENSIONS : FILE_EXTENSIONS;
  return extensions.join(",");
}

function hintForKind(kind: UploadKind): string {
  const maxMb = Math.round(getMaxBytes(kind) / (1024 * 1024));
  const extensions =
    kind === "image" ? IMAGE_EXTENSIONS : FILE_EXTENSIONS;
  return `Up to ${maxMb} MB — ${extensions.join(", ")}`;
}

interface UploadResponse {
  success: boolean;
  key?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string | null;
  error?: string;
}

/**
 * Drag-and-drop upload for file/image items. Validates client-side (mirrors
 * the server schema), posts to `POST /api/uploads` with `XMLHttpRequest` so
 * upload progress is real, and reports the stored key upward. Images render
 * an inline preview (local object URL — no item id exists yet); files render
 * name + size.
 */
export function FileUpload({ kind, value, onUploaded, onClear, disabled }: FileUploadProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Abort any in-flight upload and revoke the preview object URL on unmount.
  useEffect(
    () => () => {
      xhrRef.current?.abort();
      xhrRef.current = null;
      setPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
    },
    [],
  );

  const uploading = progress !== null;
  const interactive = !disabled && !uploading;

  const startUpload = (picked: File): void => {
    const check = validateUploadFile(
      { name: picked.name, size: picked.size, type: picked.type },
      kind,
    );
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setProgress(0);
    if (kind === "image") {
      const url = URL.createObjectURL(picked);
      setPreviewUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return url;
      });
    }

    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      xhrRef.current = null;
      let body: UploadResponse | null = null;
      try {
        body = JSON.parse(xhr.responseText) as UploadResponse;
      } catch (parseError) {
        logger.error("File upload response parse failed", parseError);
      }
      if (
        xhr.status >= 200 &&
        xhr.status < 300 &&
        body?.success === true &&
        body.key &&
        body.fileName &&
        typeof body.fileSize === "number"
      ) {
        setProgress(null);
        onUploaded({
          key: body.key,
          fileName: body.fileName,
          fileSize: body.fileSize,
          mimeType: body.mimeType ?? null,
        });
      } else {
        setProgress(null);
        setError(body?.error ?? "Couldn't upload file");
      }
    };
    xhr.onerror = () => {
      xhrRef.current = null;
      setProgress(null);
      setError("Couldn't upload file");
    };
    xhr.onabort = () => {
      xhrRef.current = null;
      setProgress(null);
    };
    const form = new FormData();
    form.append("file", picked);
    form.append("kind", kind);
    xhr.open("POST", "/api/uploads");
    xhr.send(form);
  };

  const handleFiles = (files: FileList | null): void => {
    if (!interactive || !files || files.length === 0) return;
    const first = files[0];
    if (first) startUpload(first);
  };

  const cancelUpload = (): void => {
    xhrRef.current?.abort();
  };

  const handleClear = (): void => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setError(null);
    onClear();
  };

  if (value) {
    return (
      <div>
        <span className="mb-1.5 block text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {kind === "image" ? "Image" : "File"}
        </span>
        {kind === "image" && previewUrl ? (
          <div className="overflow-hidden rounded-xl border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={value.fileName}
              className="max-h-56 w-full object-contain bg-muted/30"
            />
          </div>
        ) : null}
        <div className="mt-2 flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm">
          {kind === "image" ? (
            <ImagePlus aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          ) : (
            <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          )}
          <span className="truncate">{value.fileName}</span>
          <span className="ml-auto shrink-0 text-xs text-muted-foreground">
            {formatFileSize(value.fileSize)}
          </span>
          <button
            type="button"
            onClick={handleClear}
            disabled={disabled}
            aria-label="Remove file"
            className="rounded-md p-1 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <span className="mb-1.5 block text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {kind === "image" ? "Image" : "File"}
      </span>
      <div
        role="button"
        tabIndex={interactive ? 0 : -1}
        aria-disabled={interactive ? undefined : true}
        aria-label={`Upload ${kind}`}
        onClick={() => {
          if (interactive) inputRef.current?.click();
        }}
        onKeyDown={(event) => {
          if ((event.key === "Enter" || event.key === " ") && interactive) {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (interactive) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFiles(event.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center gap-1.5 rounded-xl border border-dashed px-4 py-6 text-center transition-colors",
          dragging
            ? "border-violet-400 bg-violet-500/10"
            : "border-muted-foreground/30 hover:border-muted-foreground/60",
          !interactive && "opacity-60",
        )}
      >
        <UploadCloud aria-hidden="true" className="size-6 text-muted-foreground" />
        <p className="text-sm font-medium">
          Drag &amp; drop your {kind} here, or browse
        </p>
        <p className="text-xs text-muted-foreground">{hintForKind(kind)}</p>
        {uploading ? (
          <div className="mt-2 w-full max-w-xs">
            <div
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Upload progress"
              className="h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500 transition-[width]"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
              Uploading… {progress}%
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  cancelUpload();
                }}
                className="font-medium text-foreground underline-offset-4 hover:underline"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </div>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={acceptForKind(kind)}
        disabled={!interactive}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          handleFiles(event.target.files);
          event.target.value = "";
        }}
      />
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

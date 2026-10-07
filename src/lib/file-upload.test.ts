import { describe, expect, it } from "vitest";

import {
  buildR2Key,
  extractR2Key,
  FILE_MAX_BYTES,
  formatFileSize,
  getFileExtension,
  getMaxBytes,
  IMAGE_MAX_BYTES,
  validateUploadFile,
} from "./file-upload";

describe("getFileExtension", () => {
  it("lowercases the extension and keeps the leading dot", () => {
    expect(getFileExtension("Photo.PNG")).toBe(".png");
    expect(getFileExtension("archive.tar.gz")).toBe(".gz");
  });

  it("returns empty string when there is no usable extension", () => {
    expect(getFileExtension("README")).toBe("");
    expect(getFileExtension(".gitignore")).toBe("");
    expect(getFileExtension("file.")).toBe("");
  });
});

describe("getMaxBytes", () => {
  it("caps images at 5 MB and files at 10 MB", () => {
    expect(IMAGE_MAX_BYTES).toBe(5 * 1024 * 1024);
    expect(FILE_MAX_BYTES).toBe(10 * 1024 * 1024);
    expect(getMaxBytes("image")).toBe(IMAGE_MAX_BYTES);
    expect(getMaxBytes("file")).toBe(FILE_MAX_BYTES);
  });
});

describe("validateUploadFile", () => {
  it("accepts a valid image and a valid document", () => {
    expect(
      validateUploadFile(
        { name: "shot.png", size: 1024, type: "image/png" },
        "image",
      ),
    ).toEqual({ ok: true });
    expect(
      validateUploadFile(
        { name: "notes.pdf", size: 1024, type: "application/pdf" },
        "file",
      ),
    ).toEqual({ ok: true });
  });

  it("accepts an unknown MIME when the extension is allowed", () => {
    expect(
      validateUploadFile({ name: "data.toml", size: 64, type: "" }, "file"),
    ).toEqual({ ok: true });
  });

  it("rejects empty files", () => {
    const result = validateUploadFile(
      { name: "empty.png", size: 0, type: "image/png" },
      "image",
    );
    expect(result.ok).toBe(false);
  });

  it("rejects oversized uploads with the kind limit", () => {
    const image = validateUploadFile(
      { name: "big.png", size: IMAGE_MAX_BYTES + 1, type: "image/png" },
      "image",
    );
    expect(image).toEqual({
      ok: false,
      error: "File exceeds the 5 MB limit for images",
    });
    const file = validateUploadFile(
      { name: "big.pdf", size: FILE_MAX_BYTES + 1, type: "application/pdf" },
      "file",
    );
    expect(file).toEqual({
      ok: false,
      error: "File exceeds the 10 MB limit for files",
    });
  });

  it("rejects extensions outside the kind allowlist", () => {
    expect(
      validateUploadFile(
        { name: "movie.mp4", size: 1024, type: "video/mp4" },
        "file",
      ).ok,
    ).toBe(false);
    expect(
      validateUploadFile(
        { name: "doc.pdf", size: 1024, type: "application/pdf" },
        "image",
      ).ok,
    ).toBe(false);
  });

  it("rejects a mismatched MIME type", () => {
    const result = validateUploadFile(
      { name: "doc.pdf", size: 1024, type: "image/png" },
      "file",
    );
    expect(result.ok).toBe(false);
  });
});

describe("buildR2Key", () => {
  it("namespaces by user and keeps the extension", () => {
    expect(buildR2Key("user-1", "Photo.PNG", "abc123")).toBe("user-1/abc123.png");
  });

  it("sanitizes unsafe characters", () => {
    expect(buildR2Key("user@x.io", "a.pdf", "id/../x")).toBe("user_x_io/idx.pdf");
  });
});

describe("extractR2Key", () => {
  it("returns raw keys untouched", () => {
    expect(extractR2Key("user-1/abc.png")).toBe("user-1/abc.png");
  });

  it("strips the public base URL", () => {
    expect(
      extractR2Key(
        "https://pub.r2.dev/user-1/abc.png",
        "https://pub.r2.dev",
      ),
    ).toBe("user-1/abc.png");
  });

  it("falls back to the pathname for other URLs", () => {
    expect(extractR2Key("https://cdn.example.com/a/b/c.pdf")).toBe("a/b/c.pdf");
  });

  it("returns null for empty or missing values", () => {
    expect(extractR2Key(null)).toBeNull();
    expect(extractR2Key("   ")).toBeNull();
    expect(extractR2Key("https://pub.r2.dev", "https://pub.r2.dev")).toBeNull();
  });
});

describe("formatFileSize", () => {
  it("formats bytes, KB, and MB", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});

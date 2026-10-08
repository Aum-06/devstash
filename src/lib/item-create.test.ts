import { describe, expect, it } from "vitest";

import {
  createItemSchema,
  isCreatableItemType,
} from "./item-create";

describe("createItemSchema", () => {
  const snippet = {
    itemType: "snippet",
    title: "My snippet",
    description: "A helpful snippet",
    content: "console.log(1)",
    url: null,
    language: "typescript",
    tags: ["react", "hooks"],
  };

  it("accepts a full valid snippet payload", () => {
    const result = createItemSchema.safeParse(snippet);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("My snippet");
      expect(result.data.tags).toEqual(["react", "hooks"]);
    }
  });

  it("accepts a valid link payload without content", () => {
    const result = createItemSchema.safeParse({
      itemType: "link",
      title: "Docs",
      description: "",
      content: "",
      url: "https://example.com/docs",
      language: "",
      tags: [],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.url).toBe("https://example.com/docs");
      expect(result.data.content).toBeNull();
    }
  });

  it("rejects a blank title", () => {
    const result = createItemSchema.safeParse({ ...snippet, title: "   " });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown item type", () => {
    const result = createItemSchema.safeParse({ ...snippet, itemType: "video" });
    expect(result.success).toBe(false);
  });

  it("accepts a valid file payload with an R2 key", () => {
    const result = createItemSchema.safeParse({
      itemType: "file",
      title: "Report",
      description: "",
      content: "",
      url: "",
      language: "",
      fileUrl: "user-1/abc123.pdf",
      fileName: "report.pdf",
      fileSize: 1024,
      tags: [],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.fileUrl).toBe("user-1/abc123.pdf");
      expect(result.data.content).toBeNull();
      expect(result.data.url).toBeNull();
    }
  });

  it("accepts a valid image payload", () => {
    const result = createItemSchema.safeParse({
      itemType: "image",
      title: "Screenshot",
      description: null,
      content: null,
      url: null,
      language: null,
      fileUrl: "user-1/shot.png",
      fileName: "shot.png",
      fileSize: 2048,
      tags: [],
    });
    expect(result.success).toBe(true);
  });

  it("requires an upload for file and image types", () => {
    for (const itemType of ["file", "image"]) {
      const result = createItemSchema.safeParse({
        itemType,
        title: "Upload",
        description: null,
        content: null,
        url: null,
        language: null,
        fileUrl: "",
        fileName: "",
        fileSize: null,
        tags: [],
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((issue) => issue.path.includes("fileUrl"))).toBe(
          true,
        );
      }
    }
  });

  it("requires content for snippet, prompt, command, and note", () => {
    for (const itemType of ["snippet", "prompt", "command", "note"]) {
      const result = createItemSchema.safeParse({
        ...snippet,
        itemType,
        content: "   ",
        url: null,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((issue) => issue.path.includes("content"))).toBe(
          true,
        );
      }
    }
  });

  it("requires a URL for links", () => {
    const missing = createItemSchema.safeParse({
      itemType: "link",
      title: "Docs",
      description: null,
      content: null,
      url: "",
      language: null,
      tags: [],
    });
    expect(missing.success).toBe(false);

    const invalid = createItemSchema.safeParse({
      itemType: "link",
      title: "Docs",
      description: null,
      content: null,
      url: "not a url",
      language: null,
      tags: [],
    });
    expect(invalid.success).toBe(false);
  });

  it("normalizes blank optionals to null and trims the URL", () => {
    const result = createItemSchema.safeParse({
      itemType: "link",
      title: "  Docs  ",
      description: "   ",
      content: "",
      url: "  https://example.com/x  ",
      language: "  ",
      tags: [],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Docs");
      expect(result.data.description).toBeNull();
      expect(result.data.url).toBe("https://example.com/x");
      expect(result.data.language).toBeNull();
    }
  });

  it("dedupes tags and preserves order", () => {
    const result = createItemSchema.safeParse({ ...snippet, tags: ["b", "a", "b"] });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.tags).toEqual(["b", "a"]);
  });

  it("leaves collectionIds undefined when omitted", () => {
    const result = createItemSchema.safeParse(snippet);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.collectionIds).toBeUndefined();
  });

  it("accepts collection ids and dedupes them", () => {
    const result = createItemSchema.safeParse({
      ...snippet,
      collectionIds: ["c1", "c2", "c1"],
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.collectionIds).toEqual(["c1", "c2"]);
  });

  it("rejects blank collection ids", () => {
    const result = createItemSchema.safeParse({ ...snippet, collectionIds: ["   "] });
    expect(result.success).toBe(false);
  });
});

describe("isCreatableItemType", () => {
  it("accepts the seven dialog types", () => {
    for (const name of ["snippet", "prompt", "command", "note", "file", "image", "link"]) {
      expect(isCreatableItemType(name)).toBe(true);
    }
  });

  it("rejects unknown and miscased types", () => {
    expect(isCreatableItemType("video")).toBe(false);
    expect(isCreatableItemType("Snippet")).toBe(false);
    expect(isCreatableItemType("")).toBe(false);
  });
});

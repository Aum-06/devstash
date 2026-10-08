import { describe, it, expect } from "vitest";
import {
  formatTagsForInput,
  formatValidationError,
  isValidHttpUrl,
  parseTagsInput,
  showsContentField,
  showsLanguageField,
  showsMarkdownField,
  showsUrlField,
  updateItemFlagSchema,
  updateItemSchema,
} from "./item-update";

describe("updateItemSchema", () => {
  const base = {
    title: "My snippet",
    description: "A helpful snippet",
    content: "console.log(1)",
    url: null,
    language: "typescript",
    tags: ["react", "hooks"],
  };

  it("accepts a full valid payload", () => {
    const result = updateItemSchema.safeParse(base);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("My snippet");
      expect(result.data.tags).toEqual(["react", "hooks"]);
    }
  });

  it("rejects a blank title", () => {
    const result = updateItemSchema.safeParse({ ...base, title: "   " });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(formatValidationError(result.error)).toContain("Title is required");
    }
  });

  it("trims the title", () => {
    const result = updateItemSchema.safeParse({ ...base, title: "  Padded  " });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.title).toBe("Padded");
  });

  it("normalizes blank optionals to null", () => {
    const result = updateItemSchema.safeParse({
      ...base,
      description: "   ",
      content: "",
      url: "",
      language: "  ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.description).toBeNull();
      expect(result.data.content).toBeNull();
      expect(result.data.url).toBeNull();
      expect(result.data.language).toBeNull();
    }
  });

  it("preserves content whitespace when non-blank", () => {
    const result = updateItemSchema.safeParse({ ...base, content: "  indented()" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.content).toBe("  indented()");
  });

  it("accepts a valid https URL and trims it", () => {
    const result = updateItemSchema.safeParse({
      ...base,
      url: "  https://example.com/x  ",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.url).toBe("https://example.com/x");
  });

  it("rejects a non-URL string", () => {
    const result = updateItemSchema.safeParse({ ...base, url: "not a url" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(formatValidationError(result.error)).toContain("Enter a valid URL");
    }
  });

  it("rejects non-http(s) URLs", () => {
    const result = updateItemSchema.safeParse({ ...base, url: "ftp://files.example.com" });
    expect(result.success).toBe(false);
  });

  it("dedupes tags and preserves order", () => {
    const result = updateItemSchema.safeParse({ ...base, tags: ["b", "a", "b"] });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.tags).toEqual(["b", "a"]);
  });

  it("trims tags and rejects empty entries", () => {
    const ok = updateItemSchema.safeParse({ ...base, tags: ["  react "] });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.tags).toEqual(["react"]);

    const bad = updateItemSchema.safeParse({ ...base, tags: ["   "] });
    expect(bad.success).toBe(false);
  });

  it("leaves collectionIds undefined when omitted (memberships untouched)", () => {
    const result = updateItemSchema.safeParse(base);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.collectionIds).toBeUndefined();
  });

  it("accepts collection ids and dedupes them", () => {
    const result = updateItemSchema.safeParse({
      ...base,
      collectionIds: ["c1", "c2", "c1"],
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.collectionIds).toEqual(["c1", "c2"]);
  });

  it("rejects blank collection ids", () => {
    const result = updateItemSchema.safeParse({ ...base, collectionIds: ["   "] });
    expect(result.success).toBe(false);
  });
});

describe("updateItemFlagSchema", () => {
  it("accepts isFavorite/isPinned with a boolean", () => {
    expect(
      updateItemFlagSchema.safeParse({ field: "isFavorite", value: true }).success,
    ).toBe(true);
    expect(
      updateItemFlagSchema.safeParse({ field: "isPinned", value: false }).success,
    ).toBe(true);
  });

  it("rejects unknown fields and non-boolean values", () => {
    expect(
      updateItemFlagSchema.safeParse({ field: "title", value: true }).success,
    ).toBe(false);
    expect(
      updateItemFlagSchema.safeParse({ field: "isFavorite", value: "yes" }).success,
    ).toBe(false);
    expect(updateItemFlagSchema.safeParse({}).success).toBe(false);
  });
});

describe("parseTagsInput", () => {
  it("splits on commas, trims, drops empties, dedupes", () => {
    expect(parseTagsInput("react, hooks ,, react ,  ")).toEqual(["react", "hooks"]);
  });

  it("returns an empty array for blank input", () => {
    expect(parseTagsInput("   ")).toEqual([]);
  });
});

describe("formatTagsForInput", () => {
  it("joins tag objects with commas", () => {
    expect(formatTagsForInput([{ name: "a" }, { name: "b" }])).toBe("a, b");
  });

  it("handles plain strings and empty arrays", () => {
    expect(formatTagsForInput(["a"])).toBe("a");
    expect(formatTagsForInput([])).toBe("");
  });
});

describe("isValidHttpUrl", () => {
  it("accepts http and https", () => {
    expect(isValidHttpUrl("https://example.com")).toBe(true);
    expect(isValidHttpUrl("http://localhost:3000/x")).toBe(true);
  });

  it("rejects other schemes and garbage", () => {
    expect(isValidHttpUrl("ftp://files.example.com")).toBe(false);
    expect(isValidHttpUrl("notaurl")).toBe(false);
    expect(isValidHttpUrl("")).toBe(false);
  });
});

describe("field visibility helpers", () => {
  it("shows content for snippet, prompt, command, note only", () => {
    expect(showsContentField("snippet")).toBe(true);
    expect(showsContentField("prompt")).toBe(true);
    expect(showsContentField("command")).toBe(true);
    expect(showsContentField("note")).toBe(true);
    expect(showsContentField("link")).toBe(false);
    expect(showsContentField("file")).toBe(false);
    expect(showsContentField("Snippet")).toBe(true);
  });

  it("shows language for snippet and command only", () => {
    expect(showsLanguageField("snippet")).toBe(true);
    expect(showsLanguageField("command")).toBe(true);
    expect(showsLanguageField("prompt")).toBe(false);
    expect(showsLanguageField("link")).toBe(false);
  });

  it("shows markdown for prompt and note only", () => {
    expect(showsMarkdownField("prompt")).toBe(true);
    expect(showsMarkdownField("note")).toBe(true);
    expect(showsMarkdownField("Note")).toBe(true);
    expect(showsMarkdownField("snippet")).toBe(false);
    expect(showsMarkdownField("command")).toBe(false);
    expect(showsMarkdownField("link")).toBe(false);
  });

  it("shows URL for links only", () => {
    expect(showsUrlField("link")).toBe(true);
    expect(showsUrlField("Link")).toBe(true);
    expect(showsUrlField("snippet")).toBe(false);
  });
});

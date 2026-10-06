import { describe, expect, it } from "vitest";
import { normalizeItemTypeParam } from "./item-types";

describe("normalizeItemTypeParam", () => {
  it("maps each plural slug to its singular type name", () => {
    expect(normalizeItemTypeParam("snippets")).toBe("snippet");
    expect(normalizeItemTypeParam("prompts")).toBe("prompt");
    expect(normalizeItemTypeParam("commands")).toBe("command");
    expect(normalizeItemTypeParam("notes")).toBe("note");
    expect(normalizeItemTypeParam("files")).toBe("file");
    expect(normalizeItemTypeParam("images")).toBe("image");
    expect(normalizeItemTypeParam("links")).toBe("link");
  });

  it("passes singular names through", () => {
    expect(normalizeItemTypeParam("snippet")).toBe("snippet");
    expect(normalizeItemTypeParam("note")).toBe("note");
  });

  it("is case-insensitive and trims whitespace", () => {
    expect(normalizeItemTypeParam("Snippets")).toBe("snippet");
    expect(normalizeItemTypeParam("  NOTES  ")).toBe("note");
  });

  it("passes unknown slugs through for a DB-miss 404", () => {
    expect(normalizeItemTypeParam("foobar")).toBe("foobar");
    // Ends in "s" but the singular form is not a system type.
    expect(normalizeItemTypeParam("glass")).toBe("glass");
  });
});

import { describe, expect, it } from "vitest";

import { getCardCopyText } from "./item-copy";

describe("getCardCopyText", () => {
  it("prefers content for text types", () => {
    expect(
      getCardCopyText({
        title: "Hook",
        content: "const x = 1;",
        url: null,
      }),
    ).toBe("const x = 1;");
  });

  it("falls back to url for links", () => {
    expect(
      getCardCopyText({
        title: "Docs",
        content: null,
        url: "https://example.com",
      }),
    ).toBe("https://example.com");
  });

  it("falls back to title for file/image cards", () => {
    expect(
      getCardCopyText({ title: "photo.png", content: null, url: null }),
    ).toBe("photo.png");
  });

  it("prefers content over url when both are set", () => {
    expect(
      getCardCopyText({
        title: "T",
        content: "body",
        url: "https://example.com",
      }),
    ).toBe("body");
  });
});

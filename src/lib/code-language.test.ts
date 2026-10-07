import { describe, expect, it } from "vitest";

import {
  CODE_EDITOR_MAX_HEIGHT,
  CODE_EDITOR_MIN_HEIGHT,
  getCodeEditorHeight,
  normalizeMonacoLanguage,
} from "./code-language";

describe("normalizeMonacoLanguage", () => {
  it("maps common labels case-insensitively", () => {
    expect(normalizeMonacoLanguage("TypeScript")).toBe("typescript");
    expect(normalizeMonacoLanguage("Bash")).toBe("shell");
    expect(normalizeMonacoLanguage("Dockerfile")).toBe("dockerfile");
    expect(normalizeMonacoLanguage("JS")).toBe("javascript");
    expect(normalizeMonacoLanguage("yml")).toBe("yaml");
  });

  it("falls back to plaintext for empty or unknown languages", () => {
    expect(normalizeMonacoLanguage(null)).toBe("plaintext");
    expect(normalizeMonacoLanguage(undefined)).toBe("plaintext");
    expect(normalizeMonacoLanguage("")).toBe("plaintext");
    expect(normalizeMonacoLanguage("   ")).toBe("plaintext");
    expect(normalizeMonacoLanguage("some-made-up-lang")).toBe("plaintext");
  });
});

describe("getCodeEditorHeight", () => {
  it("clamps short content to the minimum height", () => {
    expect(getCodeEditorHeight("")).toBe(CODE_EDITOR_MIN_HEIGHT);
    expect(getCodeEditorHeight("one line")).toBe(CODE_EDITOR_MIN_HEIGHT);
  });

  it("grows with line count", () => {
    const short = getCodeEditorHeight("a\nb");
    const taller = getCodeEditorHeight("a\nb\nc\nd\ne\nf");
    expect(taller).toBeGreaterThan(short);
  });

  it("caps tall content at the spec max of 400px", () => {
    const tall = Array.from({ length: 100 }, (_, i) => `line ${i}`).join("\n");
    expect(getCodeEditorHeight(tall)).toBe(CODE_EDITOR_MAX_HEIGHT);
  });
});

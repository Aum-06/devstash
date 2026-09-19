import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { formatTypeLabel, pluralLabel, timeAgo, typeLabel } from "./dashboard-helpers";

describe("formatTypeLabel", () => {
  it("capitalizes single type", () => {
    expect(formatTypeLabel("snippet")).toBe("Snippet");
  });

  it("pluralizes", () => {
    expect(formatTypeLabel("snippet", { plural: true })).toBe("Snippets");
    expect(formatTypeLabel("command", { plural: true })).toBe("Commands");
  });

  it("handles empty plural false", () => {
    expect(formatTypeLabel("link", { plural: false })).toBe("Link");
  });
});

describe("typeLabel (deprecated alias)", () => {
  it("delegates to formatTypeLabel", () => {
    expect(typeLabel("prompt")).toBe("Prompt");
  });
});

describe("pluralLabel (legacy)", () => {
  it("delegates to formatTypeLabel plural", () => {
    expect(pluralLabel("note")).toBe("Notes");
  });
});

describe("timeAgo", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-09-19T12:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns Just now for <60s", () => {
    const date = new Date("2026-09-19T11:59:30Z");
    expect(timeAgo(date)).toBe("Just now");
  });

  it("returns minutes ago", () => {
    const date = new Date("2026-09-19T11:55:00Z");
    // Intl.RelativeTimeFormat narrow -> "5m ago" or similar
    const result = timeAgo(date);
    expect(result).toMatch(/5.*m/);
  });

  it("returns Yesterday for 1 day", () => {
    const date = new Date("2026-09-18T12:00:00Z");
    expect(timeAgo(date)).toBe("Yesterday");
  });

  it("returns days ago for <7 days", () => {
    const date = new Date("2026-09-16T12:00:00Z");
    const result = timeAgo(date);
    expect(result).toMatch(/3.*d/);
  });

  it("returns weeks ago", () => {
    const date = new Date("2026-09-05T12:00:00Z");
    const result = timeAgo(date);
    expect(result).toMatch(/2.*w/);
  });

  it("returns months ago", () => {
    const date = new Date("2026-07-19T12:00:00Z");
    const result = timeAgo(date);
    expect(result).toMatch(/2.*mo/);
  });

  it("returns years ago", () => {
    const date = new Date("2024-09-19T12:00:00Z");
    const result = timeAgo(date);
    expect(result).toMatch(/2.*y/);
  });
});

import { describe, it, expect } from "vitest";
import { DASHBOARD_LIMITS, sanitizeColor, DEMO_USER_EMAIL, GREETING_HOURS, UNKNOWN_TYPE_SORT_ORDER } from "./constants";

describe("constants", () => {
  it("defines DASHBOARD_LIMITS", () => {
    expect(DASHBOARD_LIMITS.pinnedItems).toBe(6);
    expect(DASHBOARD_LIMITS.recentItems).toBe(10);
    expect(DASHBOARD_LIMITS.recentCollections).toBe(6);
    expect(DASHBOARD_LIMITS.sidebarRecentCollections).toBe(4);
    expect(DASHBOARD_LIMITS.sidebarFavoriteCollections).toBe(20);
    expect(DASHBOARD_LIMITS.collectionTypeSample).toBe(200);
  });

  it("defines DEMO_USER_EMAIL", () => {
    expect(DEMO_USER_EMAIL).toBe("demo@devstash.io");
  });

  it("defines GREETING_HOURS", () => {
    expect(GREETING_HOURS.morningEnd).toBe(12);
    expect(GREETING_HOURS.afternoonEnd).toBe(18);
  });

  it("defines UNKNOWN_TYPE_SORT_ORDER", () => {
    expect(UNKNOWN_TYPE_SORT_ORDER).toBe(99);
  });
});

describe("sanitizeColor", () => {
  it("allows known colors", () => {
    expect(sanitizeColor("#3b82f6")).toBe("#3b82f6");
    expect(sanitizeColor("#FDE047")).toBe("#fde047");
  });

  it("allows any valid 6 hex", () => {
    expect(sanitizeColor("#abcdef")).toBe("#abcdef");
  });

  it("rejects invalid colors", () => {
    expect(sanitizeColor("red")).toBeNull();
    expect(sanitizeColor("javascript:alert(1)")).toBeNull();
    expect(sanitizeColor("#12345")).toBeNull();
    expect(sanitizeColor(null)).toBeNull();
    expect(sanitizeColor(undefined)).toBeNull();
  });

  it("rejects non-hex with extra chars", () => {
    expect(sanitizeColor("#3b82f6; background: red")).toBeNull();
  });
});

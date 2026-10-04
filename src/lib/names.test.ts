import { describe, expect, it } from "vitest";

import { firstNameFromIdentity } from "./names";

describe("firstNameFromIdentity", () => {
  it("takes first word of name", () => {
    expect(firstNameFromIdentity("Brad Traversy", "b@t.io")).toBe("Brad");
  });

  it("falls back to email local part when name missing", () => {
    expect(firstNameFromIdentity(null, "jane.doe@x.io")).toBe("jane.doe");
  });

  it("handles email-only identity without domain split issues", () => {
    expect(firstNameFromIdentity("  ", "demo@devstash.io")).toBe("demo");
  });

  it("returns null when both blank", () => {
    expect(firstNameFromIdentity(null, null)).toBeNull();
    expect(firstNameFromIdentity("   ", "   ")).toBeNull();
  });
});

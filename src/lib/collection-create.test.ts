import { describe, expect, it } from "vitest";

import { createCollectionSchema } from "./collection-create";

describe("createCollectionSchema", () => {
  it("accepts a name with a description", () => {
    const result = createCollectionSchema.safeParse({
      name: "React Patterns",
      description: "Useful React patterns",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("React Patterns");
      expect(result.data.description).toBe("Useful React patterns");
    }
  });

  it("accepts a name without a description", () => {
    for (const description of [null, "", "   "]) {
      const result = createCollectionSchema.safeParse({
        name: "AI Workflows",
        description,
      });
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.description).toBeNull();
    }
  });

  it("trims the name", () => {
    const result = createCollectionSchema.safeParse({
      name: "  DevOps  ",
      description: null,
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.name).toBe("DevOps");
  });

  it("rejects a blank name", () => {
    for (const name of ["", "   "]) {
      const result = createCollectionSchema.safeParse({
        name,
        description: null,
      });
      expect(result.success).toBe(false);
    }
  });

  it("rejects a missing name", () => {
    const result = createCollectionSchema.safeParse({ description: null });
    expect(result.success).toBe(false);
  });
});

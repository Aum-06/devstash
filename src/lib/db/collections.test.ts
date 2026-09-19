import { describe, it, expect } from "vitest";
import { rankTypesByFrequency } from "./collections";

describe("rankTypesByFrequency", () => {
  it("ranks types by frequency descending", () => {
    const row = {
      items: [
        { item: { id: "1", itemType: { id: "a", name: "snippet", icon: "Code", color: "#3b82f6" } } },
        { item: { id: "2", itemType: { id: "b", name: "prompt", icon: "Sparkles", color: "#8b5cf6" } } },
        { item: { id: "3", itemType: { id: "a", name: "snippet", icon: "Code", color: "#3b82f6" } } },
        { item: { id: "4", itemType: { id: "a", name: "snippet", icon: "Code", color: "#3b82f6" } } },
        { item: { id: "5", itemType: { id: "b", name: "prompt", icon: "Sparkles", color: "#8b5cf6" } } },
      ],
    };
    const ranked = rankTypesByFrequency(row);
    expect(ranked[0]!.info.name).toBe("snippet");
    expect(ranked[0]!.count).toBe(3);
    expect(ranked[1]!.info.name).toBe("prompt");
    expect(ranked[1]!.count).toBe(2);
  });

  it("handles empty", () => {
    expect(rankTypesByFrequency({ items: [] })).toEqual([]);
  });

  it("handles single type", () => {
    const row = {
      items: [{ item: { id: "1", itemType: { id: "a", name: "link", icon: "Link", color: "#10b981" } } }],
    };
    const ranked = rankTypesByFrequency(row);
    expect(ranked).toHaveLength(1);
    expect(ranked[0]!.info.name).toBe("link");
  });
});

import { describe, it, expect } from "vitest";
import { toDashboardItem } from "./items";

describe("toDashboardItem", () => {
  it("maps item with collectionName from first ordered collection", () => {
    const item = {
      id: "item1",
      title: "Test",
      description: "desc",
      isPinned: true,
      isFavorite: false,
      createdAt: new Date("2026-09-18T10:00:00Z"),
      updatedAt: new Date("2026-09-18T12:00:00Z"),
      itemType: { id: "t1", name: "snippet", icon: "Code", color: "#3b82f6" },
      collections: [{ collection: { id: "c1", name: "Alpha" } }],
    };
    const result = toDashboardItem(item);
    expect(result.collectionName).toBe("Alpha");
    expect(result.title).toBe("Test");
    expect(result.isPinned).toBe(true);
  });

  it("returns null when no collections", () => {
    const item = {
      id: "item2",
      title: "No coll",
      description: null,
      isPinned: false,
      isFavorite: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      itemType: { id: "t2", name: "prompt", icon: "Sparkles", color: "#8b5cf6" },
      collections: [],
    };
    const result = toDashboardItem(item);
    expect(result.collectionName).toBeNull();
  });

  it("preserves itemType", () => {
    const item = {
      id: "item3",
      title: "X",
      description: null,
      isPinned: false,
      isFavorite: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      itemType: { id: "tx", name: "link", icon: "Link", color: "#10b981" },
      collections: [],
    };
    const result = toDashboardItem(item);
    expect(result.itemType.name).toBe("link");
  });
});

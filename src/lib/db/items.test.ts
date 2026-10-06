import { describe, it, expect } from "vitest";
import { toDashboardItem, toItemDetail } from "./items";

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

describe("toItemDetail", () => {
  const base = {
    id: "item1",
    title: "Review prompt",
    description: "desc",
    content: "Review this PR",
    contentType: "TEXT",
    url: null,
    fileUrl: null,
    fileName: null,
    fileSize: null,
    language: null,
    isPinned: false,
    isFavorite: true,
    createdAt: new Date("2026-09-18T10:00:00Z"),
    updatedAt: new Date("2026-09-18T12:00:00Z"),
    itemType: { id: "t1", name: "prompt", icon: "Sparkles", color: "#8b5cf6" },
  };

  it("maps full detail with collections and tags", () => {
    const result = toItemDetail({
      ...base,
      collections: [
        { collection: { id: "c1", name: "AI Workflows" } },
        { collection: { id: "c2", name: "Review" } },
      ],
      tags: [
        { id: "g1", name: "prompt" },
        { id: "g2", name: "reference" },
      ],
    });
    expect(result.id).toBe("item1");
    expect(result.content).toBe("Review this PR");
    expect(result.collections).toEqual([
      { id: "c1", name: "AI Workflows" },
      { id: "c2", name: "Review" },
    ]);
    expect(result.tags).toEqual([
      { id: "g1", name: "prompt" },
      { id: "g2", name: "reference" },
    ]);
    expect(result.itemType.name).toBe("prompt");
  });

  it("maps empty collections and tags to empty arrays", () => {
    const result = toItemDetail({ ...base, collections: [], tags: [] });
    expect(result.collections).toEqual([]);
    expect(result.tags).toEqual([]);
  });

  it("preserves url and file fields for non-text types", () => {
    const result = toItemDetail({
      ...base,
      content: null,
      contentType: "URL",
      url: "https://example.com",
      collections: [],
      tags: [],
    });
    expect(result.url).toBe("https://example.com");
    expect(result.contentType).toBe("URL");
  });
});

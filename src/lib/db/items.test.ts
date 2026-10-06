import { beforeEach, describe, expect, it, vi } from "vitest";
import { createItem, deleteItem, toDashboardItem, toItemDetail } from "./items";

const mocks = vi.hoisted(() => ({
  itemFindFirst: vi.fn(),
  itemDelete: vi.fn(),
  itemCreate: vi.fn(),
  itemTypeFindFirst: vi.fn(),
  loggerError: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    item: {
      findFirst: mocks.itemFindFirst,
      delete: mocks.itemDelete,
      create: mocks.itemCreate,
    },
    itemType: { findFirst: mocks.itemTypeFindFirst },
  },
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    error: mocks.loggerError,
    warn: vi.fn(),
    info: vi.fn(),
  },
}));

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

describe("createItem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const createdRow = {
    id: "item1",
    title: "My snippet",
    description: null,
    content: "console.log(1)",
    contentType: "TEXT",
    url: null,
    fileUrl: null,
    fileName: null,
    fileSize: null,
    language: "typescript",
    isPinned: false,
    isFavorite: false,
    createdAt: new Date("2026-09-18T10:00:00Z"),
    updatedAt: new Date("2026-09-18T12:00:00Z"),
    itemType: { id: "t1", name: "snippet", icon: "Code", color: "#3b82f6" },
    collections: [],
    tags: [{ id: "g1", name: "react" }],
  };

  it("creates a TEXT item scoped to the user with connectOrCreate tags", async () => {
    mocks.itemTypeFindFirst.mockResolvedValue({ id: "t1" });
    mocks.itemCreate.mockResolvedValue(createdRow);

    const result = await createItem("user1", {
      itemType: "snippet",
      title: "My snippet",
      description: null,
      content: "console.log(1)",
      url: null,
      language: "typescript",
      tags: ["react"],
    });

    expect(mocks.itemTypeFindFirst).toHaveBeenCalledWith({
      where: { name: "snippet", OR: [{ userId: null }, { userId: "user1" }] },
      select: { id: true },
    });
    const createArg = mocks.itemCreate.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(createArg.data).toMatchObject({
      userId: "user1",
      itemTypeId: "t1",
      title: "My snippet",
      contentType: "TEXT",
      tags: {
        connectOrCreate: [{ where: { name: "react" }, create: { name: "react" } }],
      },
    });
    expect(result?.id).toBe("item1");
    expect(result?.tags).toEqual([{ id: "g1", name: "react" }]);
  });

  it("stores links as URL content type", async () => {
    mocks.itemTypeFindFirst.mockResolvedValue({ id: "t7" });
    mocks.itemCreate.mockResolvedValue({
      ...createdRow,
      content: null,
      contentType: "URL",
      url: "https://example.com",
      language: null,
      itemType: { id: "t7", name: "link", icon: "Link", color: "#10b981" },
    });

    const result = await createItem("user1", {
      itemType: "link",
      title: "Docs",
      description: null,
      content: null,
      url: "https://example.com",
      language: null,
      tags: [],
    });

    const createArg = mocks.itemCreate.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(createArg.data).toMatchObject({
      contentType: "URL",
      url: "https://example.com",
    });
    expect(result?.contentType).toBe("URL");
  });

  it("returns null without creating when the type does not resolve", async () => {
    mocks.itemTypeFindFirst.mockResolvedValue(null);

    const result = await createItem("user1", {
      itemType: "snippet",
      title: "My snippet",
      description: null,
      content: "console.log(1)",
      url: null,
      language: null,
      tags: [],
    });

    expect(result).toBeNull();
    expect(mocks.itemCreate).not.toHaveBeenCalled();
  });

  it("throws DB errors so the action can map them to a generic message", async () => {
    mocks.itemTypeFindFirst.mockResolvedValue({ id: "t1" });
    mocks.itemCreate.mockRejectedValue(new Error("pooler hiccup"));

    await expect(
      createItem("user1", {
        itemType: "snippet",
        title: "My snippet",
        description: null,
        content: "console.log(1)",
        url: null,
        language: null,
        tags: [],
      }),
    ).rejects.toThrow("pooler hiccup");
    expect(mocks.loggerError).toHaveBeenCalled();
  });
});

describe("deleteItem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deletes the item and returns its id when it belongs to the user", async () => {
    mocks.itemFindFirst.mockResolvedValue({ id: "item1" });
    mocks.itemDelete.mockResolvedValue({ id: "item1" });

    const result = await deleteItem("user1", "item1");

    expect(result).toEqual({ id: "item1" });
    expect(mocks.itemFindFirst).toHaveBeenCalledWith({
      where: { id: "item1", userId: "user1" },
      select: { id: true },
    });
    expect(mocks.itemDelete).toHaveBeenCalledWith({
      where: { id: "item1" },
      select: { id: true },
    });
  });

  it("returns null without deleting when the item is missing or belongs to someone else", async () => {
    mocks.itemFindFirst.mockResolvedValue(null);

    const result = await deleteItem("user1", "not-mine");

    expect(result).toBeNull();
    expect(mocks.itemDelete).not.toHaveBeenCalled();
  });

  it("returns null when the item vanishes between the ownership check and the delete (P2025)", async () => {
    mocks.itemFindFirst.mockResolvedValue({ id: "item1" });
    mocks.itemDelete.mockRejectedValue({ code: "P2025" });

    const result = await deleteItem("user1", "item1");

    expect(result).toBeNull();
  });

  it("throws other DB errors so the action can map them to a generic message", async () => {
    mocks.itemFindFirst.mockResolvedValue({ id: "item1" });
    mocks.itemDelete.mockRejectedValue(new Error("pooler hiccup"));

    await expect(deleteItem("user1", "item1")).rejects.toThrow("pooler hiccup");
    expect(mocks.loggerError).toHaveBeenCalled();
  });
});

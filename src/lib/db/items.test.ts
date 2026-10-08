import { beforeEach, describe, expect, it, vi } from "vitest";
import { createItem, deleteItem, toDashboardItem, toItemDetail, updateItem } from "./items";

const mocks = vi.hoisted(() => ({
  itemFindFirst: vi.fn(),
  itemDelete: vi.fn(),
  itemCreate: vi.fn(),
  itemUpdate: vi.fn(),
  collectionFindMany: vi.fn(),
  itemTypeFindFirst: vi.fn(),
  loggerError: vi.fn(),
  loggerWarn: vi.fn(),
  r2Delete: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    item: {
      findFirst: mocks.itemFindFirst,
      delete: mocks.itemDelete,
      create: mocks.itemCreate,
      update: mocks.itemUpdate,
    },
    itemType: { findFirst: mocks.itemTypeFindFirst },
    collection: { findMany: mocks.collectionFindMany },
  },
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    error: mocks.loggerError,
    warn: mocks.loggerWarn,
    info: vi.fn(),
  },
}));

vi.mock("@/lib/r2", () => ({
  deleteFromR2: mocks.r2Delete,
}));

describe("toDashboardItem", () => {
  it("maps item with collectionName from first ordered collection", () => {
    const item = {
      id: "item1",
      title: "Test",
      description: "desc",
      content: "const x = 1;",
      url: null,
      isPinned: true,
      isFavorite: false,
      createdAt: new Date("2026-09-18T10:00:00Z"),
      updatedAt: new Date("2026-09-18T12:00:00Z"),
      fileName: null,
      fileSize: null,
      itemType: { id: "t1", name: "snippet", icon: "Code", color: "#3b82f6" },
      collections: [{ collection: { id: "c1", name: "Alpha" } }],
    };
    const result = toDashboardItem(item);
    expect(result.collectionName).toBe("Alpha");
    expect(result.title).toBe("Test");
    expect(result.content).toBe("const x = 1;");
    expect(result.url).toBeNull();
    expect(result.isPinned).toBe(true);
  });

  it("returns null when no collections", () => {
    const item = {
      id: "item2",
      title: "No coll",
      description: null,
      content: null,
      url: null,
      isPinned: false,
      isFavorite: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      fileName: null,
      fileSize: null,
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
      content: null,
      url: "https://example.com",
      isPinned: false,
      isFavorite: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      fileName: "notes.pdf",
      fileSize: 1024,
      itemType: { id: "tx", name: "link", icon: "Link", color: "#10b981" },
      collections: [],
    };
    const result = toDashboardItem(item);
    expect(result.itemType.name).toBe("link");
    expect(result.fileName).toBe("notes.pdf");
    expect(result.fileSize).toBe(1024);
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
      fileUrl: null,
      fileName: null,
      fileSize: null,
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
      fileUrl: null,
      fileName: null,
      fileSize: null,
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

  it("stores files as FILE content type with the R2 key", async () => {
    mocks.itemTypeFindFirst.mockResolvedValue({ id: "t5" });
    mocks.itemCreate.mockResolvedValue({
      ...createdRow,
      content: null,
      contentType: "FILE",
      url: null,
      language: null,
      fileUrl: "user1/abc.pdf",
      fileName: "report.pdf",
      fileSize: 1024,
      itemType: { id: "t5", name: "file", icon: "File", color: "#6b7280" },
    });

    const result = await createItem("user1", {
      itemType: "file",
      title: "Report",
      description: null,
      content: null,
      url: null,
      language: null,
      fileUrl: "user1/abc.pdf",
      fileName: "report.pdf",
      fileSize: 1024,
      tags: [],
    });

    const createArg = mocks.itemCreate.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(createArg.data).toMatchObject({
      contentType: "FILE",
      content: null,
      url: null,
      fileUrl: "user1/abc.pdf",
      fileName: "report.pdf",
      fileSize: 1024,
    });
    expect(result?.contentType).toBe("FILE");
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
      fileUrl: null,
      fileName: null,
      fileSize: null,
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
        fileUrl: null,
        fileName: null,
        fileSize: null,
        tags: [],
      }),
    ).rejects.toThrow("pooler hiccup");
    expect(mocks.loggerError).toHaveBeenCalled();
  });

  it("connects owned collections and drops foreign ids", async () => {
    mocks.itemTypeFindFirst.mockResolvedValue({ id: "t1" });
    mocks.collectionFindMany.mockResolvedValue([{ id: "c1" }]);
    mocks.itemCreate.mockResolvedValue({
      ...createdRow,
      collections: [{ collection: { id: "c1", name: "Alpha" } }],
    });

    const result = await createItem("user1", {
      itemType: "snippet",
      title: "My snippet",
      description: null,
      content: "console.log(1)",
      url: null,
      language: null,
      fileUrl: null,
      fileName: null,
      fileSize: null,
      tags: [],
      collectionIds: ["c1", "c2"],
    });

    expect(mocks.collectionFindMany).toHaveBeenCalledWith({
      where: { id: { in: ["c1", "c2"] }, userId: "user1" },
      select: { id: true },
    });
    const createArg = mocks.itemCreate.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(createArg.data).toMatchObject({
      collections: { create: [{ collection: { connect: { id: "c1" } } }] },
    });
    expect(result?.collections).toEqual([{ id: "c1", name: "Alpha" }]);
  });

  it("skips the ownership lookup when no collections are selected", async () => {
    mocks.itemTypeFindFirst.mockResolvedValue({ id: "t1" });
    mocks.itemCreate.mockResolvedValue(createdRow);

    await createItem("user1", {
      itemType: "snippet",
      title: "My snippet",
      description: null,
      content: "console.log(1)",
      url: null,
      language: null,
      fileUrl: null,
      fileName: null,
      fileSize: null,
      tags: [],
    });

    expect(mocks.collectionFindMany).not.toHaveBeenCalled();
    const createArg = mocks.itemCreate.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(createArg.data).toMatchObject({ collections: { create: [] } });
  });
});

describe("updateItem collections", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const updateBase = {
    title: "My snippet",
    description: null,
    content: "console.log(1)",
    url: null,
    language: "typescript",
    tags: [] as string[],
  };

  const updatedRow = {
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
    collections: [] as Array<{ collection: { id: string; name: string } }>,
    tags: [],
  };

  it("replaces memberships when collectionIds are present", async () => {
    mocks.itemFindFirst.mockResolvedValue({ id: "item1" });
    mocks.collectionFindMany.mockResolvedValue([{ id: "c1" }]);
    mocks.itemUpdate.mockResolvedValue({
      ...updatedRow,
      collections: [{ collection: { id: "c1", name: "Alpha" } }],
    });

    const result = await updateItem("user1", "item1", {
      ...updateBase,
      collectionIds: ["c1", "c2"],
    });

    expect(mocks.collectionFindMany).toHaveBeenCalledWith({
      where: { id: { in: ["c1", "c2"] }, userId: "user1" },
      select: { id: true },
    });
    const updateArg = mocks.itemUpdate.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(updateArg.data).toMatchObject({
      collections: {
        deleteMany: {},
        create: [{ collection: { connect: { id: "c1" } } }],
      },
    });
    expect(result?.collections).toEqual([{ id: "c1", name: "Alpha" }]);
  });

  it("clears memberships when collectionIds are empty", async () => {
    mocks.itemFindFirst.mockResolvedValue({ id: "item1" });
    mocks.itemUpdate.mockResolvedValue(updatedRow);

    await updateItem("user1", "item1", { ...updateBase, collectionIds: [] });

    expect(mocks.collectionFindMany).not.toHaveBeenCalled();
    const updateArg = mocks.itemUpdate.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(updateArg.data).toMatchObject({
      collections: { deleteMany: {}, create: [] },
    });
  });

  it("leaves memberships untouched when collectionIds are omitted", async () => {
    mocks.itemFindFirst.mockResolvedValue({ id: "item1" });
    mocks.itemUpdate.mockResolvedValue(updatedRow);

    await updateItem("user1", "item1", updateBase);

    expect(mocks.collectionFindMany).not.toHaveBeenCalled();
    const updateArg = mocks.itemUpdate.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(updateArg.data).not.toHaveProperty("collections");
  });

  it("returns null without updating when the item is missing or belongs to someone else", async () => {
    mocks.itemFindFirst.mockResolvedValue(null);

    const result = await updateItem("user1", "not-mine", {
      ...updateBase,
      collectionIds: ["c1"],
    });

    expect(result).toBeNull();
    expect(mocks.itemUpdate).not.toHaveBeenCalled();
    expect(mocks.collectionFindMany).not.toHaveBeenCalled();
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
      select: { id: true, fileUrl: true },
    });
    expect(mocks.itemDelete).toHaveBeenCalledWith({
      where: { id: "item1" },
      select: { id: true },
    });
  });

  it("deletes the R2 object when the item has an upload", async () => {
    mocks.itemFindFirst.mockResolvedValue({
      id: "item1",
      fileUrl: "user1/abc.pdf",
    });
    mocks.itemDelete.mockResolvedValue({ id: "item1" });
    mocks.r2Delete.mockResolvedValue(undefined);

    const result = await deleteItem("user1", "item1");

    expect(result).toEqual({ id: "item1" });
    expect(mocks.r2Delete).toHaveBeenCalledWith("user1/abc.pdf");
  });

  it("still deletes the row when R2 cleanup fails", async () => {
    mocks.itemFindFirst.mockResolvedValue({
      id: "item1",
      fileUrl: "user1/abc.pdf",
    });
    mocks.itemDelete.mockResolvedValue({ id: "item1" });
    mocks.r2Delete.mockRejectedValue(new Error("r2 down"));

    const result = await deleteItem("user1", "item1");

    expect(result).toEqual({ id: "item1" });
    expect(mocks.loggerWarn).toHaveBeenCalled();
  });

  it("skips R2 cleanup when the item has no upload", async () => {
    mocks.itemFindFirst.mockResolvedValue({ id: "item1", fileUrl: null });
    mocks.itemDelete.mockResolvedValue({ id: "item1" });

    await deleteItem("user1", "item1");

    expect(mocks.r2Delete).not.toHaveBeenCalled();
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

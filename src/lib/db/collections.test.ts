import { beforeEach, describe, it, expect, vi } from "vitest";
import {
  createCollection,
  getCollectionOptions,
  rankTypesByFrequency,
} from "./collections";

const mocks = vi.hoisted(() => ({
  collectionCreate: vi.fn(),
  collectionFindMany: vi.fn(),
  loggerError: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    collection: {
      create: mocks.collectionCreate,
      findMany: mocks.collectionFindMany,
      count: vi.fn(),
    },
  },
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    error: mocks.loggerError,
    warn: vi.fn(),
    info: vi.fn(),
  },
}));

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

describe("createCollection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const createdRow = {
    id: "col1",
    name: "React Patterns",
    description: "Useful React patterns",
    isFavorite: false,
    createdAt: new Date("2026-10-08T10:00:00Z"),
    updatedAt: new Date("2026-10-08T10:00:00Z"),
  };

  it("creates the collection scoped to the user", async () => {
    mocks.collectionCreate.mockResolvedValue(createdRow);

    const result = await createCollection("user1", {
      name: "React Patterns",
      description: "Useful React patterns",
    });

    expect(mocks.collectionCreate).toHaveBeenCalledWith({
      data: {
        userId: "user1",
        name: "React Patterns",
        description: "Useful React patterns",
      },
      select: {
        id: true,
        name: true,
        description: true,
        isFavorite: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    expect(result).toEqual(createdRow);
  });

  it("creates without a description", async () => {
    mocks.collectionCreate.mockResolvedValue({ ...createdRow, description: null });

    const result = await createCollection("user1", {
      name: "AI Workflows",
      description: null,
    });

    const createArg = mocks.collectionCreate.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(createArg.data).toMatchObject({ userId: "user1", description: null });
    expect(result?.description).toBeNull();
  });

  it("throws DB errors so the action can map them to a generic message", async () => {
    mocks.collectionCreate.mockRejectedValue(new Error("pooler hiccup"));

    await expect(
      createCollection("user1", { name: "DevOps", description: null }),
    ).rejects.toThrow("pooler hiccup");
    expect(mocks.loggerError).toHaveBeenCalled();
  });
});

describe("getCollectionOptions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the user's collections ordered by name", async () => {
    mocks.collectionFindMany.mockResolvedValue([
      { id: "c2", name: "Beta" },
      { id: "c1", name: "Alpha" },
    ]);

    const result = await getCollectionOptions("user1");

    expect(mocks.collectionFindMany).toHaveBeenCalledWith({
      where: { userId: "user1" },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    });
    expect(result).toEqual([
      { id: "c2", name: "Beta" },
      { id: "c1", name: "Alpha" },
    ]);
  });

  it("returns an empty list when the query fails", async () => {
    mocks.collectionFindMany.mockRejectedValue(new Error("pooler hiccup"));

    const result = await getCollectionOptions("user1");

    expect(result).toEqual([]);
    expect(mocks.loggerError).toHaveBeenCalled();
  });
});

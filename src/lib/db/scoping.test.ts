import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindMany: vi.fn(),
  itemCount: vi.fn(),
  collectionFindMany: vi.fn(),
  collectionCount: vi.fn(),
  itemTypeFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    item: { findMany: mocks.itemFindMany, count: mocks.itemCount },
    collection: {
      findMany: mocks.collectionFindMany,
      count: mocks.collectionCount,
    },
    itemType: { findMany: mocks.itemTypeFindMany },
  },
}));

import { getItemStats, getPinnedItems, getRecentItems } from "./items";
import {
  getCollectionStats,
  getRecentCollections,
  getSidebarCollections,
} from "./collections";
import { getSidebarItemTypes } from "./item-types";

function userWhere(userId: string) {
  return { where: expect.objectContaining({ userId }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.itemFindMany.mockResolvedValue([]);
  mocks.itemCount.mockResolvedValue(0);
  mocks.collectionFindMany.mockResolvedValue([]);
  mocks.collectionCount.mockResolvedValue(0);
  mocks.itemTypeFindMany.mockResolvedValue([]);
});

describe("dashboard queries are scoped to the signed-in user", () => {
  it("getPinnedItems filters by userId", async () => {
    await getPinnedItems("user-pinned");
    expect(mocks.itemFindMany).toHaveBeenCalledWith(
      expect.objectContaining(userWhere("user-pinned")),
    );
  });

  it("getRecentItems filters by userId", async () => {
    await getRecentItems("user-recent");
    expect(mocks.itemFindMany).toHaveBeenCalledWith(
      expect.objectContaining(userWhere("user-recent")),
    );
  });

  it("getItemStats counts only the user's items", async () => {
    await getItemStats("user-stats");
    expect(mocks.itemCount).toHaveBeenCalledWith(userWhere("user-stats"));
    expect(mocks.itemCount).toHaveBeenCalledTimes(3);
  });

  it("getRecentCollections filters by userId", async () => {
    await getRecentCollections("user-collections");
    expect(mocks.collectionFindMany).toHaveBeenCalledWith(
      expect.objectContaining(userWhere("user-collections")),
    );
  });

  it("getSidebarCollections filters favorites and recents by userId", async () => {
    await getSidebarCollections("user-sidebar");
    expect(mocks.collectionFindMany).toHaveBeenCalledTimes(2);
    expect(mocks.collectionFindMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: expect.objectContaining({ userId: "user-sidebar", isFavorite: true }),
      }),
    );
    expect(mocks.collectionFindMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: expect.objectContaining({ userId: "user-sidebar", isFavorite: false }),
      }),
    );
  });

  it("getCollectionStats counts only the user's collections", async () => {
    await getCollectionStats("user-cstats");
    expect(mocks.collectionCount).toHaveBeenCalledWith(userWhere("user-cstats"));
    expect(mocks.collectionCount).toHaveBeenCalledTimes(2);
  });

  it("getSidebarItemTypes counts only the user's items per type", async () => {
    await getSidebarItemTypes("user-types");
    expect(mocks.itemTypeFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          _count: expect.objectContaining({
            select: expect.objectContaining({
              items: expect.objectContaining(userWhere("user-types")),
            }),
          }),
        }),
      }),
    );
  });
});

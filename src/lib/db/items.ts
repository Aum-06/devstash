import { cache } from "react";

import { prisma } from "@/lib/prisma";
import { DASHBOARD_LIMITS, ITEM_LIST_LIMIT } from "@/lib/constants";
import { logger } from "@/lib/logger";
import type { CreateItemInput } from "@/lib/item-create";
import type { UpdateItemInput } from "@/lib/item-update";

export interface DashboardItemTypeInfo {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface DashboardItemWithType {
  id: string;
  title: string;
  description: string | null;
  content: string | null;
  url: string | null;
  isPinned: boolean;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
  fileName: string | null;
  fileSize: number | null;
  itemType: DashboardItemTypeInfo;
  collectionName: string | null;
}

export interface ItemStats {
  total: number;
  pinned: number;
  addedThisMonth: number;
}

export interface ItemDetailCollection {
  id: string;
  name: string;
}

export interface ItemDetailTag {
  id: string;
  name: string;
}

export interface ItemDetail {
  id: string;
  title: string;
  description: string | null;
  content: string | null;
  contentType: string;
  url: string | null;
  fileUrl: string | null;
  fileName: string | null;
  fileSize: number | null;
  language: string | null;
  isPinned: boolean;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
  itemType: DashboardItemTypeInfo;
  collections: ItemDetailCollection[];
  tags: ItemDetailTag[];
}

const itemWithRelations = {
  itemType: {
    select: { id: true, name: true, icon: true, color: true },
  },
  collections: {
    select: {
      collection: {
        select: { id: true, name: true },
      },
    },
    orderBy: { collection: { name: "asc" } },
    take: 1,
  },
} as const;

type ItemWithRelations = {
  id: string;
  title: string;
  description: string | null;
  content: string | null;
  url: string | null;
  isPinned: boolean;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
  fileName: string | null;
  fileSize: number | null;
  itemType: DashboardItemTypeInfo;
  collections: Array<{ collection: { id: string; name: string } }>;
};

type ItemDetailWithRelations = {
  id: string;
  title: string;
  description: string | null;
  content: string | null;
  contentType: string;
  url: string | null;
  fileUrl: string | null;
  fileName: string | null;
  fileSize: number | null;
  language: string | null;
  isPinned: boolean;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
  itemType: DashboardItemTypeInfo;
  collections: Array<{ collection: { id: string; name: string } }>;
  tags: ItemDetailTag[];
};

export function toItemDetail(item: ItemDetailWithRelations): ItemDetail {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    content: item.content,
    contentType: item.contentType,
    url: item.url,
    fileUrl: item.fileUrl,
    fileName: item.fileName,
    fileSize: item.fileSize,
    language: item.language,
    isPinned: item.isPinned,
    isFavorite: item.isFavorite,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    itemType: item.itemType,
    collections: item.collections.map((entry) => entry.collection),
    tags: item.tags,
  };
}

export function toDashboardItem(item: ItemWithRelations): DashboardItemWithType {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    content: item.content,
    url: item.url,
    isPinned: item.isPinned,
    isFavorite: item.isFavorite,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    fileName: item.fileName,
    fileSize: item.fileSize,
    itemType: item.itemType,
    collectionName: item.collections[0]?.collection.name ?? null,
  };
}

export async function getPinnedItems(
  userId: string,
  limit = DASHBOARD_LIMITS.pinnedItems,
): Promise<DashboardItemWithType[]> {
  try {
    const items = await prisma.item.findMany({
      where: { userId, isPinned: true },
      orderBy: { updatedAt: "desc" },
      take: limit,
      include: itemWithRelations,
    });
    return items.map(toDashboardItem);
  } catch (error) {
    // Intentional resilience: dashboard shows empty-state CTA instead of
    // crashing; hard failures still bubble to error.tsx via throw.
    logger.error("[db] getPinnedItems failed", error);
    return [];
  }
}

export async function getRecentItems(
  userId: string,
  limit = DASHBOARD_LIMITS.recentItems,
): Promise<DashboardItemWithType[]> {
  try {
    const items = await prisma.item.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: itemWithRelations,
    });
    return items.map(toDashboardItem);
  } catch (error) {
    // Intentional resilience: dashboard shows empty-state CTA instead of
    // crashing; hard failures still bubble to error.tsx via throw.
    logger.error("[db] getRecentItems failed", error);
    return [];
  }
}

export async function getItemsByType(
  userId: string,
  itemTypeId: string,
  limit = ITEM_LIST_LIMIT,
): Promise<DashboardItemWithType[]> {
  try {
    const items = await prisma.item.findMany({
      where: { userId, itemTypeId },
      orderBy: { updatedAt: "desc" },
      take: limit,
      include: itemWithRelations,
    });
    return items.map(toDashboardItem);
  } catch (error) {
    // Intentional resilience: list page shows empty state instead of
    // crashing; hard failures still bubble to error.tsx via throw.
    logger.error("[db] getItemsByType failed", error);
    return [];
  }
}

export async function getItemDetail(
  userId: string,
  itemId: string,
): Promise<ItemDetail | null> {
  try {
    const item = await prisma.item.findFirst({
      where: { id: itemId, userId },
      include: {
        itemType: {
          select: { id: true, name: true, icon: true, color: true },
        },
        collections: {
          select: {
            collection: {
              select: { id: true, name: true },
            },
          },
          orderBy: { collection: { name: "asc" } },
        },
        tags: {
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        },
      },
    });
    if (!item) return null;
    return toItemDetail(item);
  } catch (error) {
    // Intentional resilience: drawer shows an error state instead of
    // crashing; hard failures still bubble to error.tsx via throw.
    logger.error("[db] getItemDetail failed", error);
    return null;
  }
}

/**
 * Set one flag (`isFavorite` / `isPinned`) on an item (per-user scoped).
 * Set semantics (not toggle) so the write is idempotent. Returns `null`
 * when the item doesn't exist or belongs to someone else, otherwise the
 * updated `ItemDetail` so the drawer refreshes without a second fetch.
 * DB failures throw — the server action maps them to a generic error.
 */
export async function setItemFlag(
  userId: string,
  itemId: string,
  field: "isFavorite" | "isPinned",
  value: boolean,
): Promise<ItemDetail | null> {
  const existing = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: { id: true },
  });
  if (!existing) return null;

  try {
    const item = await prisma.item.update({
      where: { id: itemId },
      data: field === "isFavorite" ? { isFavorite: value } : { isPinned: value },
      include: {
        itemType: {
          select: { id: true, name: true, icon: true, color: true },
        },
        collections: {
          select: {
            collection: {
              select: { id: true, name: true },
            },
          },
          orderBy: { collection: { name: "asc" } },
        },
        tags: {
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        },
      },
    });
    return toItemDetail(item);
  } catch (error) {
    // P2025: deleted between the ownership check and the update — same as
    // not found. Everything else bubbles to the server action's generic error.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: unknown }).code === "P2025"
    ) {
      return null;
    }
    logger.error("[db] setItemFlag failed", error);
    throw error;
  }
}

export const getItemStats = cache(async (userId: string): Promise<ItemStats> => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const [total, pinned, addedThisMonth] = await Promise.all([
      prisma.item.count({ where: { userId } }),
      prisma.item.count({ where: { userId, isPinned: true } }),
      prisma.item.count({ where: { userId, createdAt: { gte: startOfMonth } } }),
    ]);
    return { total, pinned, addedThisMonth };
  } catch (error) {
    // Intentional resilience: stats fall back to zeros; see empty states.
    logger.error("[db] getItemStats failed", error);
    return { total: 0, pinned: 0, addedThisMonth: 0 };
  }
});

/**
 * Narrow requested collection ids to the ones the user actually owns.
 * Silently drops anything else (no enumeration — same pattern as the
 * per-item ownership checks). Skips the lookup entirely when empty so
 * callers without collections pay no extra query.
 */
async function resolveOwnedCollectionIds(
  userId: string,
  ids: string[],
): Promise<string[]> {
  if (ids.length === 0) return [];
  const owned = await prisma.collection.findMany({
    where: { id: { in: ids }, userId },
    select: { id: true },
  });
  const ownedSet = new Set(owned.map((collection) => collection.id));
  return ids.filter((id) => ownedSet.has(id));
}

/**
 * Update one item (per-user scoped). Returns `null` when the item doesn't
 * exist or belongs to someone else. Tags are replaced wholesale: all
 * existing links are disconnected and the new names are connected-or-created
 * (`Tag.name` is globally unique). Collections are replaced the same way
 * when `collectionIds` is present (omitted → memberships untouched).
 * Returns the updated `ItemDetail` so the drawer can refresh without a
 * second fetch. Unlike the read helpers above,
 * DB failures throw — the server action maps them to a generic error instead
 * of conflating them with "not found".
 */
export async function updateItem(
  userId: string,
  itemId: string,
  data: UpdateItemInput,
): Promise<ItemDetail | null> {
  const existing = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: { id: true },
  });
  if (!existing) return null;

  try {
    const ownedCollectionIds =
      data.collectionIds !== undefined
        ? await resolveOwnedCollectionIds(userId, data.collectionIds)
        : null;
    const item = await prisma.item.update({
      where: { id: itemId },
      data: {
        title: data.title,
        description: data.description,
        content: data.content,
        url: data.url,
        language: data.language,
        tags: {
          set: [],
          connectOrCreate: data.tags.map((name) => ({
            where: { name },
            create: { name },
          })),
        },
        ...(ownedCollectionIds !== null
          ? {
              collections: {
                deleteMany: {},
                create: ownedCollectionIds.map((collectionId) => ({
                  collection: { connect: { id: collectionId } },
                })),
              },
            }
          : {}),
      },
      include: {
        itemType: {
          select: { id: true, name: true, icon: true, color: true },
        },
        collections: {
          select: {
            collection: {
              select: { id: true, name: true },
            },
          },
          orderBy: { collection: { name: "asc" } },
        },
        tags: {
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        },
      },
    });
    return toItemDetail(item);
  } catch (error) {
    // P2025: deleted between the ownership check and the update — same as
    // not found. Everything else bubbles to the server action's generic error.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: unknown }).code === "P2025"
    ) {
      return null;
    }
    logger.error("[db] updateItem failed", error);
    throw error;
  }
}

/**
 * Create one item for a user. Resolves the `itemType` name to the system
 * row (or the viewer's own custom row) the same way the list page does —
 * returns `null` when nothing matches instead of writing an orphan.
 * Links store `URL` + `url`, file/image types store `FILE` + the uploaded R2
 * key (`fileUrl`) with the original name/size, every other creatable type
 * stores `TEXT` + `content`. Tags are connected-or-created (`Tag.name` is
 * globally unique). Selected collections are connected after narrowing them
 * to the viewer's own (foreign ids are silently dropped). Returns the
 * created `ItemDetail` so callers refresh without a second fetch. DB
 * failures throw — the server action maps them to a generic error.
 */
export async function createItem(
  userId: string,
  data: CreateItemInput,
): Promise<ItemDetail | null> {
  const itemType = await prisma.itemType.findFirst({
    where: { name: data.itemType, OR: [{ userId: null }, { userId }] },
    select: { id: true },
  });
  if (!itemType) return null;

  const isFileType = data.itemType === "file" || data.itemType === "image";

  try {
    const ownedCollectionIds = await resolveOwnedCollectionIds(
      userId,
      data.collectionIds ?? [],
    );
    const item = await prisma.item.create({
      data: {
        userId,
        itemTypeId: itemType.id,
        title: data.title,
        description: data.description,
        contentType: data.itemType === "link" ? "URL" : isFileType ? "FILE" : "TEXT",
        content: isFileType ? null : data.content,
        url: isFileType ? null : data.url,
        language: isFileType ? null : data.language,
        fileUrl: isFileType ? data.fileUrl : null,
        fileName: isFileType ? data.fileName : null,
        fileSize: isFileType ? data.fileSize : null,
        tags: {
          connectOrCreate: data.tags.map((name) => ({
            where: { name },
            create: { name },
          })),
        },
        collections: {
          create: ownedCollectionIds.map((collectionId) => ({
            collection: { connect: { id: collectionId } },
          })),
        },
      },
      include: {
        itemType: {
          select: { id: true, name: true, icon: true, color: true },
        },
        collections: {
          select: {
            collection: {
              select: { id: true, name: true },
            },
          },
          orderBy: { collection: { name: "asc" } },
        },
        tags: {
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        },
      },
    });
    return toItemDetail(item);
  } catch (error) {
    logger.error("[db] createItem failed", error);
    throw error;
  }
}

/**
 * Delete one item (per-user scoped). Returns `null` when the item doesn't
 * exist or belongs to someone else. Join rows in `ItemCollection` cascade
 * automatically (`onDelete: Cascade`) — no extra cleanup needed. When the
 * item has an R2 upload (`fileUrl`), the object is deleted best-effort after
 * the row: a storage failure is logged but never fails the deletion. Unlike
 * the read helpers above, DB failures throw — the server action maps them to
 * a generic error instead of conflating them with "not found".
 */
export async function deleteItem(
  userId: string,
  itemId: string,
): Promise<{ id: string } | null> {
  const existing = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: { id: true, fileUrl: true },
  });
  if (!existing) return null;

  try {
    const deleted = await prisma.item.delete({
      where: { id: itemId },
      select: { id: true },
    });
    if (existing.fileUrl) {
      const { extractR2Key } = await import("@/lib/file-upload");
      const key = extractR2Key(existing.fileUrl, process.env.R2_PUBLIC_URL);
      if (key) {
        try {
          const { deleteFromR2 } = await import("@/lib/r2");
          await deleteFromR2(key);
        } catch (error) {
          // Storage cleanup must not fail the delete — the row is gone.
          logger.warn("[db] deleteItem R2 cleanup failed", error);
        }
      }
    }
    return deleted;
  } catch (error) {
    // P2025: deleted between the ownership check and the delete — same as
    // not found. Everything else bubbles to the server action's generic error.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: unknown }).code === "P2025"
    ) {
      return null;
    }
    logger.error("[db] deleteItem failed", error);
    throw error;
  }
}

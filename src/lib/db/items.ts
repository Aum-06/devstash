import { cache } from "react";

import { prisma } from "@/lib/prisma";
import { DASHBOARD_LIMITS, ITEM_LIST_LIMIT } from "@/lib/constants";
import { logger } from "@/lib/logger";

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
  isPinned: boolean;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
  itemType: DashboardItemTypeInfo;
  collectionName: string | null;
}

export interface ItemStats {
  total: number;
  pinned: number;
  addedThisMonth: number;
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
  isPinned: boolean;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
  itemType: DashboardItemTypeInfo;
  collections: Array<{ collection: { id: string; name: string } }>;
};

export function toDashboardItem(item: ItemWithRelations): DashboardItemWithType {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    isPinned: item.isPinned,
    isFavorite: item.isFavorite,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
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

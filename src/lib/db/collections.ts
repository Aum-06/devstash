import { cache } from "react";

import { prisma } from "@/lib/prisma";
import { DASHBOARD_LIMITS } from "@/lib/constants";
import { logger } from "@/lib/logger";
import type { CreateCollectionInput } from "@/lib/collection-create";

export interface CollectionTypeInfo {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface DashboardCollectionWithTypes {
  id: string;
  name: string;
  description: string | null;
  isFavorite: boolean;
  itemCount: number;
  createdAt: Date;
  updatedAt: Date;
  types: CollectionTypeInfo[];
  dominantColor: string | null;
}

export interface SidebarCollection {
  id: string;
  name: string;
  itemCount: number;
  isFavorite: boolean;
  dominantColor: string | null;
}

export interface SidebarCollections {
  favorites: SidebarCollection[];
  recents: SidebarCollection[];
}

export interface CollectionStats {
  total: number;
  favorites: number;
}

export interface CreatedCollection {
  id: string;
  name: string;
  description: string | null;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CollectionOption {
  id: string;
  name: string;
}

/**
 * All of a user's collections (id + name, alphabetical) for the item
 * create/edit collection pickers. Uncapped — the picker needs the full
 * list, unlike the sidebar/dashboard queries above.
 */

/**
 * Create one collection for a user. Only the two user-editable columns
 * (`name`, `description`) are written — new collections start unfavorited.
 * Returns the created row so callers refresh without a second fetch.
 * DB failures throw — the server action maps them to a generic error.
 */
export async function createCollection(
  userId: string,
  data: CreateCollectionInput,
): Promise<CreatedCollection> {
  try {
    return await prisma.collection.create({
      data: {
        userId,
        name: data.name,
        description: data.description,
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
  } catch (error) {
    logger.error("[db] createCollection failed", error);
    throw error;
  }
}

const collectionItemsInclude = {
  items: {
    // Type sample for dominant-color ranking — capped to avoid loading
    // thousands of rows; exact total comes from `_count` below.
    // orderBy is required by Prisma when using take on a nested relation
    // and keeps the sample deterministic.
    take: DASHBOARD_LIMITS.collectionTypeSample,
    orderBy: { addedAt: "desc" },
    select: {
      item: {
        select: {
          id: true,
          itemType: {
            select: { id: true, name: true, icon: true, color: true },
          },
        },
      },
    },
  },
  _count: {
    select: { items: true },
  },
} as const;

type CollectionItemsRow = {
  items: Array<{
    item: { id: string; itemType: CollectionTypeInfo };
  }>;
};

export function rankTypesByFrequency(row: CollectionItemsRow): { info: CollectionTypeInfo; count: number }[] {
  const counts = new Map<string, { info: CollectionTypeInfo; count: number }>();
  for (const join of row.items) {
    const type = join.item.itemType;
    const existing = counts.get(type.id);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(type.id, {
        info: { id: type.id, name: type.name, icon: type.icon, color: type.color },
        count: 1,
      });
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count);
}

function toSidebarCollection(
  collection: CollectionItemsRow & {
    id: string;
    name: string;
    isFavorite: boolean;
    _count: { items: number };
  },
): SidebarCollection {
  const ranked = rankTypesByFrequency(collection);
  return {
    id: collection.id,
    name: collection.name,
    itemCount: collection._count.items,
    isFavorite: collection.isFavorite,
    dominantColor: ranked[0]?.info.color ?? null,
  };
}

export async function getRecentCollections(
  userId: string,
  limit = DASHBOARD_LIMITS.recentCollections,
): Promise<DashboardCollectionWithTypes[]> {
  try {
    const collections = await prisma.collection.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: limit,
      include: collectionItemsInclude,
    });

    return collections.map((collection) => {
      const ranked = rankTypesByFrequency(collection);
      return {
        id: collection.id,
        name: collection.name,
        description: collection.description,
        isFavorite: collection.isFavorite,
        itemCount: collection._count.items,
        createdAt: collection.createdAt,
        updatedAt: collection.updatedAt,
        types: ranked.map((entry) => entry.info),
        dominantColor: ranked[0]?.info.color ?? null,
      };
    });
  } catch (error) {
    // Intentional resilience: dashboard shows empty-state CTA.
    logger.error("[db] getRecentCollections failed", error);
    return [];
  }
}

export async function getSidebarCollections(
  userId: string,
  recentLimit = DASHBOARD_LIMITS.sidebarRecentCollections,
  favoritesLimit = DASHBOARD_LIMITS.sidebarFavoriteCollections,
): Promise<SidebarCollections> {
  try {
    const [favorites, recents] = await Promise.all([
      prisma.collection.findMany({
        where: { userId, isFavorite: true },
        orderBy: { updatedAt: "desc" },
        take: favoritesLimit,
        include: collectionItemsInclude,
      }),
      prisma.collection.findMany({
        where: { userId, isFavorite: false },
        orderBy: { updatedAt: "desc" },
        take: recentLimit,
        include: collectionItemsInclude,
      }),
    ]);

    return {
      favorites: favorites.map(toSidebarCollection),
      recents: recents.map(toSidebarCollection),
    };
  } catch (error) {
    // Intentional resilience: sidebar renders without collections.
    logger.error("[db] getSidebarCollections failed", error);
    return { favorites: [], recents: [] };
  }
}

export async function getCollectionOptions(
  userId: string,
): Promise<CollectionOption[]> {
  try {
    return await prisma.collection.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    });
  } catch (error) {
    // Intentional resilience: pickers render with an empty list.
    logger.error("[db] getCollectionOptions failed", error);
    return [];
  }
}

export const getCollectionStats = cache(async (userId: string): Promise<CollectionStats> => {
  try {
    const [total, favorites] = await Promise.all([
      prisma.collection.count({ where: { userId } }),
      prisma.collection.count({ where: { userId, isFavorite: true } }),
    ]);
    return { total, favorites };
  } catch (error) {
    // Intentional resilience: stats fall back to zeros.
    logger.error("[db] getCollectionStats failed", error);
    return { total: 0, favorites: 0 };
  }
});

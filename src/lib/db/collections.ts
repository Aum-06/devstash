import { cache } from "react";

import { prisma } from "@/lib/prisma";
import { DASHBOARD_LIMITS } from "@/lib/constants";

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

const collectionItemsInclude = {
  items: {
    include: {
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
  },
): SidebarCollection {
  const ranked = rankTypesByFrequency(collection);
  return {
    id: collection.id,
    name: collection.name,
    itemCount: collection.items.length,
    isFavorite: collection.isFavorite,
    dominantColor: ranked[0]?.info.color ?? null,
  };
}

export async function getRecentCollections(
  limit = DASHBOARD_LIMITS.recentCollections,
): Promise<DashboardCollectionWithTypes[]> {
  try {
    const collections = await prisma.collection.findMany({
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
        itemCount: collection.items.length,
        createdAt: collection.createdAt,
        updatedAt: collection.updatedAt,
        types: ranked.map((entry) => entry.info),
        dominantColor: ranked[0]?.info.color ?? null,
      };
    });
  } catch (error) {
    console.error("[db] getRecentCollections failed", error);
    return [];
  }
}

export async function getSidebarCollections(
  recentLimit = DASHBOARD_LIMITS.sidebarRecentCollections,
): Promise<SidebarCollections> {
  try {
    const [favorites, recents] = await Promise.all([
      prisma.collection.findMany({
        where: { isFavorite: true },
        orderBy: { updatedAt: "desc" },
        include: collectionItemsInclude,
      }),
      prisma.collection.findMany({
        where: { isFavorite: false },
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
    console.error("[db] getSidebarCollections failed", error);
    return { favorites: [], recents: [] };
  }
}

export const getCollectionStats = cache(async (): Promise<CollectionStats> => {
  try {
    const [total, favorites] = await Promise.all([
      prisma.collection.count(),
      prisma.collection.count({ where: { isFavorite: true } }),
    ]);
    return { total, favorites };
  } catch (error) {
    console.error("[db] getCollectionStats failed", error);
    return { total: 0, favorites: 0 };
  }
});

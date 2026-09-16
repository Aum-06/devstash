import { prisma } from "@/lib/prisma";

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

export interface CollectionStats {
  total: number;
  favorites: number;
}

export async function getRecentCollections(
  limit = 6,
): Promise<DashboardCollectionWithTypes[]> {
  const collections = await prisma.collection.findMany({
    orderBy: { updatedAt: "desc" },
    take: limit,
    include: {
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
    },
  });

  return collections.map((collection) => {
    const counts = new Map<string, { info: CollectionTypeInfo; count: number }>();
    for (const join of collection.items) {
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
    const ranked = [...counts.values()].sort((a, b) => b.count - a.count);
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
}

export async function getCollectionStats(): Promise<CollectionStats> {
  const [total, favorites] = await Promise.all([
    prisma.collection.count(),
    prisma.collection.count({ where: { isFavorite: true } }),
  ]);
  return { total, favorites };
}

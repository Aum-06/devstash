import { prisma } from "@/lib/prisma";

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

function toDashboardItem(item: ItemWithRelations): DashboardItemWithType {
  const names = item.collections
    .map((join) => join.collection.name)
    .sort((a, b) => a.localeCompare(b));
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    isPinned: item.isPinned,
    isFavorite: item.isFavorite,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    itemType: item.itemType,
    collectionName: names[0] ?? null,
  };
}

export async function getPinnedItems(
  limit = 6,
): Promise<DashboardItemWithType[]> {
  const items = await prisma.item.findMany({
    where: { isPinned: true },
    orderBy: { updatedAt: "desc" },
    take: limit,
    include: itemWithRelations,
  });
  return items.map(toDashboardItem);
}

export async function getRecentItems(
  limit = 10,
): Promise<DashboardItemWithType[]> {
  const items = await prisma.item.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: itemWithRelations,
  });
  return items.map(toDashboardItem);
}

export async function getItemStats(): Promise<ItemStats> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const [total, pinned, addedThisMonth] = await Promise.all([
    prisma.item.count(),
    prisma.item.count({ where: { isPinned: true } }),
    prisma.item.count({ where: { createdAt: { gte: startOfMonth } } }),
  ]);
  return { total, pinned, addedThisMonth };
}

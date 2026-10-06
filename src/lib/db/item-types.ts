import { cache } from "react";

import { prisma } from "@/lib/prisma";
import { SYSTEM_TYPE_ORDER, UNKNOWN_TYPE_SORT_ORDER } from "@/lib/constants";
import { logger } from "@/lib/logger";

export interface SidebarItemType {
  id: string;
  name: string;
  icon: string;
  color: string;
  itemCount: number;
}

export interface ItemTypeInfo {
  id: string;
  name: string;
  icon: string;
  color: string;
}

const SYSTEM_TYPE_NAMES = new Set<string>(SYSTEM_TYPE_ORDER);

/**
 * Normalize a `/items/[type]` URL slug to the singular `ItemType.name`
 * stored in the DB (e.g. `snippets` -> `snippet`). Unknown slugs pass
 * through unchanged so the caller can 404 on the DB miss.
 */
export function normalizeItemTypeParam(typeParam: string): string {
  const slug = typeParam.toLowerCase().trim();
  if (SYSTEM_TYPE_NAMES.has(slug)) return slug;
  if (slug.endsWith("s")) {
    const singular = slug.slice(0, -1);
    if (SYSTEM_TYPE_NAMES.has(singular)) return singular;
  }
  return slug;
}

/**
 * Resolve a URL slug to its item type (system or the viewer's own custom
 * type). Returns null when the slug matches nothing.
 */
export async function getItemTypeByParam(
  userId: string,
  typeParam: string,
): Promise<ItemTypeInfo | null> {
  try {
    const name = normalizeItemTypeParam(typeParam);
    const type = await prisma.itemType.findFirst({
      where: { name, OR: [{ userId: null }, { userId }] },
      select: { id: true, name: true, icon: true, color: true },
    });
    return type;
  } catch (error) {
    logger.error("[db] getItemTypeByParam failed", error);
    return null;
  }
}

export const getSidebarItemTypes = cache(async (userId: string): Promise<SidebarItemType[]> => {
  try {
    const types = await prisma.itemType.findMany({
      where: { isSystem: true },
      select: {
        id: true,
        name: true,
        icon: true,
        color: true,
        _count: { select: { items: { where: { userId } } } },
      },
    });

    const order = new Map<string, number>(SYSTEM_TYPE_ORDER.map((name, index) => [name, index] as [string, number]));

    return types
      .map((type) => ({
        id: type.id,
        name: type.name,
        icon: type.icon,
        color: type.color,
        itemCount: type._count.items,
      }))
      .sort(
        (a, b) =>
          (order.get(a.name) ?? UNKNOWN_TYPE_SORT_ORDER) -
          (order.get(b.name) ?? UNKNOWN_TYPE_SORT_ORDER),
      );
  } catch (error) {
    // Intentional resilience: sidebar renders without types.
    logger.error("[db] getSidebarItemTypes failed", error);
    return [];
  }
});

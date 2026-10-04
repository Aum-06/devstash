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

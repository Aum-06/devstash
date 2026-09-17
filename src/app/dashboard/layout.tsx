import type { ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getSidebarCollections } from "@/lib/db/collections";
import { getSidebarItemTypes } from "@/lib/db/item-types";
import { getItemStats } from "@/lib/db/items";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [itemTypes, { favorites, recents }, { total }] = await Promise.all([
    getSidebarItemTypes(),
    getSidebarCollections(4),
    getItemStats(),
  ]);

  return (
    <DashboardShell
      sidebarData={{
        totalItems: total,
        itemTypes,
        favoriteCollections: favorites,
        recentCollections: recents,
      }}
    >
      {children}
    </DashboardShell>
  );
}

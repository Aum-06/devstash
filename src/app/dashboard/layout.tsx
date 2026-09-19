import type { ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getSidebarCollections } from "@/lib/db/collections";
import { getSidebarItemTypes } from "@/lib/db/item-types";
import { getItemStats } from "@/lib/db/items";
import { getDemoUser } from "@/lib/db/user";
import { DASHBOARD_LIMITS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard — DevStash",
  description: "Your developer knowledge, right where you left it.",
};

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [itemTypes, { favorites, recents }, { total }, demoUser] = await Promise.all([
    getSidebarItemTypes(),
    getSidebarCollections(DASHBOARD_LIMITS.sidebarRecentCollections),
    getItemStats(),
    getDemoUser(),
  ]);

  return (
    <DashboardShell
      sidebarData={{
        totalItems: total,
        itemTypes,
        favoriteCollections: favorites,
        recentCollections: recents,
      }}
      user={demoUser}
    >
      {children}
    </DashboardShell>
  );
}

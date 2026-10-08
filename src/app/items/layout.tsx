import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getCollectionOptions, getSidebarCollections } from "@/lib/db/collections";
import { getSidebarItemTypes } from "@/lib/db/item-types";
import { getItemStats } from "@/lib/db/items";
import { DASHBOARD_LIMITS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Items — DevStash",
  description: "Browse your developer knowledge by type.",
};

// Same shell as /dashboard so type-filtered lists keep the sidebar chrome.
// Data fetching mirrors dashboard/layout.tsx; per-user scoping identical.
export default async function ItemsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  // Belt-and-braces behind the proxy: items data is per-user, so
  // unauthenticated requests redirect instead of leaking another user.
  if (!userId) {
    redirect("/sign-in");
  }

  const [itemTypes, { favorites, recents }, { total }, collectionOptions] =
    await Promise.all([
      getSidebarItemTypes(userId),
      getSidebarCollections(userId, DASHBOARD_LIMITS.sidebarRecentCollections),
      getItemStats(userId),
      getCollectionOptions(userId),
    ]);

  // Session user for shell chrome; null only if the provider omitted fields.
  const user = session.user.email
    ? { name: session.user.name ?? null, email: session.user.email, image: session.user.image ?? null }
    : null;

  return (
    <DashboardShell
      sidebarData={{
        totalItems: total,
        itemTypes,
        favoriteCollections: favorites,
        recentCollections: recents,
      }}
      collectionOptions={collectionOptions}
      user={user}
    >
      {children}
    </DashboardShell>
  );
}

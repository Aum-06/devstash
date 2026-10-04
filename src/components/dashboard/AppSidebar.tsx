"use client";

import { useState, type ReactNode } from "react";

import type { SidebarCollection } from "@/lib/db/collections";
import type { SidebarItemType } from "@/lib/db/item-types";

import { CollectionNav } from "@/components/dashboard/sidebar/CollectionNav";
import { ItemTypeNav } from "@/components/dashboard/sidebar/ItemTypeNav";
import { SidebarBrand } from "@/components/dashboard/sidebar/SidebarBrand";
import { SidebarSectionHeader } from "@/components/dashboard/sidebar/SidebarSection";
import { SidebarUser } from "@/components/dashboard/sidebar/SidebarUser";
import type { TopBarUser } from "@/types/user";

interface AppSidebarProps {
  collapsed?: boolean;
  onNavigate?: () => void;
  headerAction?: ReactNode;
  totalItems?: number;
  itemTypes?: SidebarItemType[];
  favoriteCollections?: SidebarCollection[];
  recentCollections?: SidebarCollection[];
  user?: TopBarUser | null;
}

export function AppSidebar({
  collapsed = false,
  onNavigate,
  headerAction,
  totalItems = 0,
  itemTypes = [],
  favoriteCollections = [],
  recentCollections = [],
  user,
}: AppSidebarProps) {
  const [collectionsOpen, setCollectionsOpen] = useState(true);

  return (
    <div className="flex h-full flex-col">
      <SidebarBrand collapsed={collapsed} headerAction={headerAction} />

      <nav aria-label="Dashboard" className="flex-1 overflow-y-auto p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <ItemTypeNav collapsed={collapsed} totalItems={totalItems} itemTypes={itemTypes} onNavigate={onNavigate} />

        <SidebarSectionHeader
          title="Collections"
          collapsed={collapsed}
          expanded={collectionsOpen}
          onToggle={() => setCollectionsOpen((v) => !v)}
        />

        {collectionsOpen && (
          <CollectionNav
            collapsed={collapsed}
            favorites={favoriteCollections}
            recents={recentCollections}
            onNavigate={onNavigate}
          />
        )}
      </nav>

      <SidebarUser user={user} collapsed={collapsed} onNavigate={onNavigate} />
    </div>
  );
}

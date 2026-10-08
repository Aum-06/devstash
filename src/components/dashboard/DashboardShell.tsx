"use client";

import { useCallback, useState, type ReactNode } from "react";
import { X } from "lucide-react";

import { AppSidebar } from "@/components/dashboard/AppSidebar";
import { CollectionCreateProvider } from "@/components/collections/CollectionCreateDialog";
import { ItemCreateProvider } from "@/components/items/ItemCreateDialog";
import { ItemDrawerProvider } from "@/components/items/ItemDrawer";
import type { SidebarCollection, CollectionOption } from "@/lib/db/collections";
import type { SidebarItemType } from "@/lib/db/item-types";
import type { TopBarUser } from "@/types/user";
import { TopBar } from "@/components/dashboard/TopBar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { DASHBOARD_BREAKPOINT_QUERY } from "@/lib/constants";
import { useMediaQuery } from "@/hooks/useMediaQuery";

export interface SidebarData {
  totalItems: number;
  itemTypes: SidebarItemType[];
  favoriteCollections: SidebarCollection[];
  recentCollections: SidebarCollection[];
}

interface DashboardShellProps {
  children: ReactNode;
  sidebarData: SidebarData;
  user?: TopBarUser | null;
  collectionOptions?: CollectionOption[];
}

export function DashboardShell({
  children,
  sidebarData,
  user,
  collectionOptions,
}: DashboardShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isDesktop = useMediaQuery(DASHBOARD_BREAKPOINT_QUERY);

  const handleToggleSidebar = useCallback(() => {
    if (typeof window !== "undefined" && isDesktop) {
      setCollapsed((value) => !value);
    } else {
      setMobileOpen(true);
    }
  }, [isDesktop]);

  const closeMobileSidebar = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return (
    <div className="flex min-h-screen">
      <aside
        id="dashboard-sidebar"
        className={cn("hidden shrink-0 border-r transition-[width] duration-200 lg:block", collapsed ? "w-16" : "w-64")}
      >
        <div className="sticky top-0 flex h-screen flex-col">
          <AppSidebar collapsed={collapsed} {...sidebarData} />
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" showCloseButton={false} aria-label="Sidebar" className="w-72 max-w-[85vw] gap-0 p-0 lg:hidden">
          <SheetTitle className="sr-only">Sidebar</SheetTitle>
          <AppSidebar
            onNavigate={closeMobileSidebar}
            {...sidebarData}
            headerAction={
              <Button type="button" variant="ghost" size="icon" onClick={closeMobileSidebar} aria-label="Close sidebar" className="ml-auto">
                <X aria-hidden="true" />
              </Button>
            }
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <ItemCreateProvider collections={collectionOptions ?? []}>
          <CollectionCreateProvider>
            <TopBar onToggleSidebar={handleToggleSidebar} user={user} />
            <main className="flex-1 p-6">
              <ItemDrawerProvider collections={collectionOptions ?? []}>
                {children}
              </ItemDrawerProvider>
            </main>
          </CollectionCreateProvider>
        </ItemCreateProvider>
      </div>
    </div>
  );
}

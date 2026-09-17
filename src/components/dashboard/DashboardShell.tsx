"use client";

import { useCallback, useState, type ReactNode } from "react";
import { X } from "lucide-react";

import { AppSidebar } from "@/components/dashboard/AppSidebar";
import type { SidebarCollection } from "@/lib/db/collections";
import type { SidebarItemType } from "@/lib/db/item-types";
import { TopBar } from "@/components/dashboard/TopBar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export interface SidebarData {
  totalItems: number;
  itemTypes: SidebarItemType[];
  favoriteCollections: SidebarCollection[];
  recentCollections: SidebarCollection[];
}

interface DashboardShellProps {
  children: ReactNode;
  sidebarData: SidebarData;
}

export function DashboardShell({ children, sidebarData }: DashboardShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleToggleSidebar = useCallback(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setCollapsed((value) => !value);
    } else {
      setMobileOpen(true);
    }
  }, []);

  const closeMobileSidebar = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return (
    <div className="flex min-h-screen">
      <aside
        id="dashboard-sidebar"
        className={cn(
          "hidden shrink-0 border-r transition-[width] duration-200 lg:block",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <div className="sticky top-0 flex h-screen flex-col">
          <AppSidebar collapsed={collapsed} {...sidebarData} />
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          aria-label="Sidebar"
          className="w-72 max-w-[85vw] gap-0 p-0 lg:hidden"
        >
          <SheetTitle className="sr-only">Sidebar</SheetTitle>
          <AppSidebar
            onNavigate={closeMobileSidebar}
            {...sidebarData}
            headerAction={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={closeMobileSidebar}
                aria-label="Close sidebar"
                className="ml-auto"
              >
                <X />
              </Button>
            }
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onToggleSidebar={handleToggleSidebar} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}

"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Code,
  Folder,
  LayoutGrid,
  Plus,
  Star,
} from "lucide-react";

import { ITEM_TYPE_ICONS } from "@/components/dashboard/dashboard-helpers";
import { Badge } from "@/components/ui/badge";
import type { SidebarCollection } from "@/lib/db/collections";
import type { SidebarItemType } from "@/lib/db/item-types";
import { cn } from "@/lib/utils";

function pluralLabel(name: string): string {
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}s`;
}

const SECTION_ICON_BUTTON_CLASS =
  "flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent/50 hover:text-accent-foreground";

const PRO_BADGE_ITEM_TYPES = new Set(["file", "image"]);

function SectionChevron({ expanded }: { expanded: boolean }) {
  return (
    <ChevronDown
      className={cn(
        "size-4 transition-transform duration-200",
        !expanded && "-rotate-90",
      )}
    />
  );
}

interface AppSidebarProps {
  collapsed?: boolean;
  onNavigate?: () => void;
  headerAction?: ReactNode;
  totalItems?: number;
  itemTypes?: SidebarItemType[];
  favoriteCollections?: SidebarCollection[];
  recentCollections?: SidebarCollection[];
}

export function AppSidebar({
  collapsed = false,
  onNavigate,
  headerAction,
  totalItems = 0,
  itemTypes = [],
  favoriteCollections = [],
  recentCollections = [],
}: AppSidebarProps) {
  const pathname = usePathname();
  const [collectionsOpen, setCollectionsOpen] = useState(true);

  const linkClass = (active: boolean) =>
    cn(
      "flex items-center gap-3 rounded-md px-2 py-2 text-sm transition-colors",
      collapsed && "justify-center px-0",
      active
        ? "bg-accent text-accent-foreground"
        : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground",
    );

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <div
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet-500 text-sm font-bold text-white"
          aria-hidden="true"
        >
          D
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">DevStash</p>
            <p className="truncate text-xs text-muted-foreground">
              Your second brain
            </p>
          </div>
        )}
        {headerAction}
      </div>

      <nav
        aria-label="Dashboard"
        className="flex-1 overflow-y-auto p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <p
          className={cn(
            "px-2 text-xs font-semibold tracking-widest text-muted-foreground",
            collapsed && "sr-only",
          )}
        >
          Library
        </p>
        <div className="mt-1 space-y-0.5">
          <Link
            href="/dashboard"
            onClick={onNavigate}
            title="All items"
            className={linkClass(pathname === "/dashboard")}
          >
            <LayoutGrid className="size-4 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1">All items</span>
                <span className="text-xs text-muted-foreground">
                  {totalItems}
                </span>
              </>
            )}
          </Link>

          {itemTypes.map((type) => {
            const Icon = ITEM_TYPE_ICONS[type.icon] ?? Code;
            const href = `/items/${type.name}s`;
            return (
              <Link
                key={type.id}
                href={href}
                onClick={onNavigate}
                title={pluralLabel(type.name)}
                className={linkClass(pathname === href)}
              >
                <Icon
                  className="size-4 shrink-0"
                  style={{ color: type.color }}
                />
                {!collapsed && (
                  <>
                    <span className="flex-1">{pluralLabel(type.name)}</span>
                    {PRO_BADGE_ITEM_TYPES.has(type.name) && (
                      <Badge
                        variant="secondary"
                        className="px-1.5 text-[10px] font-semibold tracking-wider"
                      >
                        PRO
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {type.itemCount}
                    </span>
                  </>
                )}
              </Link>
            );
          })}
        </div>

        <div
          className={cn(
            "mt-4 flex items-center gap-1 px-2",
            !collapsed && "min-h-9",
          )}
        >
          <p
            className={cn(
              "flex-1 text-xs font-semibold tracking-widest text-muted-foreground",
              collapsed && "sr-only",
            )}
          >
            Collections
          </p>
          {!collapsed && (
            <>
              <button
                type="button"
                aria-label="New collection"
                title="New collection"
                className={SECTION_ICON_BUTTON_CLASS}
              >
                <Plus className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setCollectionsOpen((value) => !value)}
                aria-expanded={collectionsOpen}
                aria-label={
                  collectionsOpen
                    ? "Collapse collections"
                    : "Expand collections"
                }
                className={SECTION_ICON_BUTTON_CLASS}
              >
                <SectionChevron expanded={collectionsOpen} />
              </button>
            </>
          )}
        </div>

        {collectionsOpen && (
          <>
            {favoriteCollections.length > 0 && (
              <div className="mt-1 space-y-0.5">
                {favoriteCollections.map((collection) => (
                  <Link
                    key={collection.id}
                    href={`/collections/${collection.id}`}
                    onClick={onNavigate}
                    title={collection.name}
                    className={linkClass(
                      pathname === `/collections/${collection.id}`,
                    )}
                  >
                    <Star
                      className="size-4 shrink-0 fill-amber-400 text-amber-400"
                      aria-hidden="true"
                    />
                    {!collapsed && (
                      <>
                        <span className="flex-1 truncate">
                          {collection.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {collection.itemCount}
                        </span>
                      </>
                    )}
                  </Link>
                ))}
              </div>
            )}

            {recentCollections.length > 0 && (
              <div className="mt-1 space-y-0.5">
                {recentCollections.map((collection) => (
                  <Link
                    key={collection.id}
                    href={`/collections/${collection.id}`}
                    onClick={onNavigate}
                    title={collection.name}
                    className={linkClass(
                      pathname === `/collections/${collection.id}`,
                    )}
                  >
                    <span
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        !collection.dominantColor && "bg-muted-foreground",
                      )}
                      style={
                        collection.dominantColor
                          ? { backgroundColor: collection.dominantColor }
                          : undefined
                      }
                      aria-hidden="true"
                    />
                    {!collapsed && (
                      <>
                        <span className="flex-1 truncate">
                          {collection.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {collection.itemCount}
                        </span>
                      </>
                    )}
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-1 space-y-0.5">
              <Link
                href="/collections"
                onClick={onNavigate}
                title="View all collections"
                className={linkClass(pathname === "/collections")}
              >
                <Folder className="size-4 shrink-0" />
                {!collapsed && (
                  <span className="flex-1 truncate">View all collections</span>
                )}
              </Link>
            </div>
          </>
        )}
      </nav>
    </div>
  );
}

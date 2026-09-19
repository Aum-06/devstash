"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Folder, Star } from "lucide-react";

import type { SidebarCollection } from "@/lib/db/collections";
import { sanitizeColor } from "@/lib/constants";
import { FAVORITE_STAR_GOLD } from "@/components/dashboard/dashboard-helpers";
import { cn } from "@/lib/utils";

interface CollectionNavProps {
  collapsed: boolean;
  favorites: SidebarCollection[];
  recents: SidebarCollection[];
  onNavigate?: () => void;
}

export function CollectionNav({ collapsed, favorites, recents, onNavigate }: CollectionNavProps) {
  const pathname = usePathname();

  const linkClass = (active: boolean) =>
    cn(
      "flex items-center gap-3 rounded-md px-2 py-2 text-sm transition-colors",
      collapsed && "justify-center px-0",
      active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground",
    );

  return (
    <>
      {favorites.length > 0 && (
        <div className="mt-1 space-y-0.5">
          {favorites.map((collection) => (
            <Link
              key={collection.id}
              href={`/collections/${collection.id}`}
              onClick={onNavigate}
              title={collection.name}
              className={linkClass(pathname === `/collections/${collection.id}`)}
            >
              {/* Golden favorite star — direct fill/stroke, no stylesheet dependency. */}
              <Star
                aria-hidden="true"
                fill={FAVORITE_STAR_GOLD}
                stroke={FAVORITE_STAR_GOLD}
                className="size-4 shrink-0"
              />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate">{collection.name}</span>
                  <span className="text-xs text-muted-foreground">{collection.itemCount}</span>
                </>
              )}
            </Link>
          ))}
        </div>
      )}

      {recents.length > 0 && (
        <div className="mt-1 space-y-0.5">
          {recents.map((collection) => {
            const safeColor = sanitizeColor(collection.dominantColor);
            return (
              <Link
                key={collection.id}
                href={`/collections/${collection.id}`}
                onClick={onNavigate}
                title={collection.name}
                className={linkClass(pathname === `/collections/${collection.id}`)}
              >
                <span
                  className={cn("size-2 shrink-0 rounded-full", !safeColor && "bg-muted-foreground")}
                  style={safeColor ? { backgroundColor: safeColor } : undefined}
                  aria-hidden="true"
                />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate">{collection.name}</span>
                    <span className="text-xs text-muted-foreground">{collection.itemCount}</span>
                  </>
                )}
              </Link>
            );
          })}
        </div>
      )}

      <div className="mt-1 space-y-0.5">
        <Link
          href="/collections"
          onClick={onNavigate}
          title="View all collections"
          className={linkClass(pathname === "/collections")}
        >
          <Folder aria-hidden="true" className="size-4 shrink-0" />
          {!collapsed && <span className="flex-1 truncate">View all collections</span>}
        </Link>
      </div>
    </>
  );
}

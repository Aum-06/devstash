"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Code } from "lucide-react";

import { formatTypeLabel } from "@/components/dashboard/dashboard-helpers";
import { Badge } from "@/components/ui/badge";
import type { SidebarItemType } from "@/lib/db/item-types";
import { PRO_BADGE_ITEM_TYPES, sanitizeColor } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { ITEM_TYPE_ICONS } from "@/components/dashboard/dashboard-helpers";

function typeHref(name: string): string {
  // Centralized pluralization — uses lowercased name + s with irregular map fallback.
  // Store `slug` on ItemType in DB when custom/irregular plurals are needed.
  const slug = name.toLowerCase();
  const irregular: Record<string, string> = {};
  if (irregular[slug]) return `/items/${irregular[slug]}`;
  return `/items/${slug}s`;
}

interface ItemTypeNavProps {
  collapsed: boolean;
  totalItems: number;
  itemTypes: SidebarItemType[];
  onNavigate?: () => void;
}

export function ItemTypeNav({ collapsed, totalItems, itemTypes, onNavigate }: ItemTypeNavProps) {
  const pathname = usePathname();

  const linkClass = (active: boolean) =>
    cn(
      "flex items-center gap-3 rounded-md px-2 py-2 text-sm transition-colors",
      collapsed && "justify-center px-0",
      active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground",
    );

  return (
    <>
      <p className={cn("px-2 text-xs font-semibold tracking-widest text-muted-foreground", collapsed && "sr-only")}>Library</p>
      <div className="mt-1 space-y-0.5">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          title="All items"
          className={linkClass(pathname === "/dashboard")}
        >
          <Code aria-hidden="true" className="size-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1">All items</span>
              <span className="text-xs text-muted-foreground">{totalItems}</span>
            </>
          )}
        </Link>

        {itemTypes.map((type) => {
          const Icon = ITEM_TYPE_ICONS[type.icon] ?? Code;
          const href = typeHref(type.name);
          const safeColor = sanitizeColor(type.color);
          return (
            <Link
              key={type.id}
              href={href}
              onClick={onNavigate}
              title={formatTypeLabel(type.name, { plural: true })}
              className={linkClass(pathname === href)}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" style={safeColor ? { color: safeColor } : undefined} />
              {!collapsed && (
                <>
                  <span className="flex-1">{formatTypeLabel(type.name, { plural: true })}</span>
                  {PRO_BADGE_ITEM_TYPES.has(type.name) && (
                    <Badge variant="secondary" className="px-1.5 text-[10px] font-semibold tracking-wider">
                      PRO
                    </Badge>
                  )}
                  <span className="text-xs text-muted-foreground">{type.itemCount}</span>
                </>
              )}
            </Link>
          );
        })}
      </div>
    </>
  );
}

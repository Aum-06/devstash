"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Code,
  File,
  Image,
  LayoutGrid,
  Link as LinkIcon,
  Pin,
  Plus,
  Sparkles,
  StickyNote,
  Terminal,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import {
  mockCollections,
  mockItems,
  mockItemTypeCounts,
  mockItemTypes,
} from "@/lib/mock-data";

const ITEM_TYPE_ICONS: Record<string, LucideIcon> = {
  Code,
  Sparkles,
  Terminal,
  StickyNote,
  File,
  Image,
  Link: LinkIcon,
};

const COLLECTION_COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#f97316",
  "#fde047",
  "#6b7280",
  "#ec4899",
  "#10b981",
];

function collectionColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return COLLECTION_COLORS[hash % COLLECTION_COLORS.length];
}

function pluralLabel(name: string): string {
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}s`;
}

function itemTypeById(id: string) {
  return mockItemTypes.find((type) => type.id === id);
}

const SECTION_ICON_BUTTON_CLASS =
  "flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent/50 hover:text-accent-foreground";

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
}

export function AppSidebar({
  collapsed = false,
  onNavigate,
  headerAction,
}: AppSidebarProps) {
  const pathname = usePathname();
  const [collectionsOpen, setCollectionsOpen] = useState(true);
  const [pinnedOpen, setPinnedOpen] = useState(true);

  const totalItems = Object.values(mockItemTypeCounts).reduce(
    (sum, count) => sum + count,
    0,
  );
  const pinnedItems = mockItems.filter((item) => item.isPinned);
  const favoriteCollections = mockCollections.filter(
    (collection) => collection.isFavorite,
  );
  const recentCollections = [...mockCollections]
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .filter((collection) => !collection.isFavorite)
    .slice(0, 4);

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

          {mockItemTypes.map((type) => {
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
                    <span className="text-xs text-muted-foreground">
                      {mockItemTypeCounts[
                        type.name as keyof typeof mockItemTypeCounts
                      ] ?? 0}
                    </span>
                  </>
                )}
              </Link>
            );
          })}

          <div className="my-2 border-t" role="separator" />

          {collapsed ? (
            <Link
              href="/items/pinned"
              onClick={onNavigate}
              title="Pinned items"
              className={linkClass(pathname === "/items/pinned")}
            >
              <Pin className="size-4 shrink-0" />
            </Link>
          ) : (
            <div>
              <div
                className={cn(
                  "flex items-center gap-1 rounded-md px-2 py-1 text-sm transition-colors",
                  pathname === "/items/pinned"
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground",
                )}
              >
                <Link
                  href="/items/pinned"
                  onClick={onNavigate}
                  className="flex min-w-0 flex-1 items-center gap-3 py-1"
                >
                  <Pin className="size-4 shrink-0" />
                  <span className="flex-1">Pinned items</span>
                  <span className="text-xs text-muted-foreground">
                    {pinnedItems.length}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setPinnedOpen((value) => !value)}
                  aria-expanded={pinnedOpen}
                  aria-label={
                    pinnedOpen
                      ? "Collapse pinned items"
                      : "Expand pinned items"
                  }
                  className={SECTION_ICON_BUTTON_CLASS}
                >
                  <SectionChevron expanded={pinnedOpen} />
                </button>
              </div>
              {pinnedOpen && (
                <div className="mt-0.5 space-y-0.5">
                  {pinnedItems.map((item) => {
                    const itemType = itemTypeById(item.itemTypeId);
                    const ItemIcon =
                      (itemType && ITEM_TYPE_ICONS[itemType.icon]) ?? Code;
                    return (
                      <Link
                        key={item.id}
                        href="/items/pinned"
                        onClick={onNavigate}
                        title={item.title}
                        className="flex items-center gap-3 rounded-md py-1.5 pr-2 pl-9 text-sm text-muted-foreground transition-colors hover:bg-accent/50 hover:text-accent-foreground"
                      >
                        <ItemIcon
                          className="size-3.5 shrink-0"
                          style={{ color: itemType?.color }}
                        />
                        <span className="flex-1 truncate">{item.title}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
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
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: collectionColor(collection.id) }}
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
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: collectionColor(collection.id) }}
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
          </>
        )}
      </nav>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { FolderPlus, LogOut, PanelLeft, Plus, Search, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCollectionCreate } from "@/components/collections/CollectionCreateDialog";
import { useItemCreate } from "@/components/items/ItemCreateDialog";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DEMO_USER_EMAIL } from "@/lib/constants";
import type { TopBarUser } from "@/types/user";

interface TopBarProps {
  onToggleSidebar?: () => void;
  user?: TopBarUser | null;
}

export function initials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "";
  // Handle emails: "jane.doe@x.io" -> "JD"; handles ".", "_", "-", "+" separators.
  const local = trimmed.includes("@") ? trimmed.split("@")[0] ?? "" : trimmed;
  const parts = local
    .split(/[\s._\-+]+/)
    .map((part) => part.charAt(0))
    .filter(Boolean);
  return parts.slice(0, 2).join("").toUpperCase();
}

export function TopBar({ onToggleSidebar, user }: TopBarProps) {
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { openCreate } = useCollectionCreate();
  const { openCreate: openItemCreate } = useItemCreate();
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    function handlePointerDown(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [menuOpen]);

  const displayName = user?.name ?? "Demo User";
  const displayEmail = user?.email ?? DEMO_USER_EMAIL;
  const fallback = initials(displayName) || displayEmail.charAt(0).toUpperCase() || "D";

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut({ callbackUrl: "/sign-in" });
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background px-4">
      {onToggleSidebar && (
        <Button type="button" variant="ghost" size="icon" onClick={onToggleSidebar} aria-label="Toggle sidebar" aria-controls="dashboard-sidebar">
          <PanelLeft aria-hidden="true" />
        </Button>
      )}
      <div className="relative min-w-0 flex-1 sm:max-w-sm">
        <label htmlFor="dashboard-search" className="sr-only">
          Search your stash
        </label>
        <Search aria-hidden="true" className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          ref={inputRef}
          id="dashboard-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your stash..."
          aria-label="Search your stash"
          className="pr-12 pl-9"
        />
        <kbd
          aria-hidden="true"
          className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium sm:inline-block"
        >
          ⌘K
        </kbd>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <Button
          type="button"
          onClick={() => openItemCreate()}
          aria-label="New item"
          className="mr-1 shrink-0 bg-gradient-to-r from-violet-600 to-purple-500 font-semibold text-white shadow-lg shadow-purple-500/25 hover:brightness-110"
        >
          <Plus aria-hidden="true" />
          <span className="hidden md:inline">New item</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={openCreate}
          aria-label="New collection"
          className="mr-1 shrink-0"
        >
          <FolderPlus aria-hidden="true" />
          <span className="hidden md:inline">New collection</span>
        </Button>
        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={`Account menu — signed in as ${displayName}`}
            title={`${displayName} (${displayEmail})`}
            className="rounded-full transition-shadow hover:ring-2 hover:ring-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Avatar className="size-9">
              {user?.image ? <AvatarImage src={user.image} alt={displayName} /> : null}
              <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">{fallback}</AvatarFallback>
            </Avatar>
          </button>
          {menuOpen && (
            <div
              role="menu"
              aria-label="Account"
              className="absolute top-full right-0 z-50 mt-2 w-56 rounded-md border bg-popover p-1 shadow-md"
            >
              <div className="min-w-0 px-2 py-2">
                <p className="truncate text-sm font-medium text-popover-foreground">{displayName}</p>
                <p className="truncate text-xs text-muted-foreground">{displayEmail}</p>
              </div>
              <Link
                href="/profile"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 rounded-sm px-2 py-2 text-sm text-popover-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <UserRound aria-hidden="true" className="size-4 shrink-0" />
                Profile
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={handleSignOut}
                disabled={signingOut}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-2 text-sm text-popover-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
              >
                <LogOut aria-hidden="true" className="size-4 shrink-0" />
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

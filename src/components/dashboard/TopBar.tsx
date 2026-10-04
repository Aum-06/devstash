"use client";

import { useEffect, useRef, useState } from "react";
import { PanelLeft, Plus, Search, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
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
  const inputRef = useRef<HTMLInputElement>(null);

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

  const displayName = user?.name ?? "Demo User";
  const displayEmail = user?.email ?? DEMO_USER_EMAIL;
  const fallback = initials(displayName) || displayEmail.charAt(0).toUpperCase() || "D";

  return (
    <header className="flex h-16 items-center gap-2 border-b px-4">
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
          aria-label="New item (coming soon)"
          title="Coming soon"
          disabled
        >
          <Plus aria-hidden="true" />
          <span className="hidden sm:inline">New item</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Settings (coming soon)"
          title="Coming soon"
          disabled
        >
          <SlidersHorizontal aria-hidden="true" />
        </Button>
        <span
          role="img"
          aria-label={`Signed in as ${displayName} (${displayEmail})`}
          title={`${displayName} (${displayEmail})`}
          className="rounded-full"
        >
          <Avatar className="size-9">
            {user?.image ? <AvatarImage src={user.image} alt={displayName} /> : null}
            <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">{fallback}</AvatarFallback>
          </Avatar>
        </span>
      </div>
    </header>
  );
}

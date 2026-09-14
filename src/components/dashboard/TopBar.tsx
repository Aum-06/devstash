"use client";

import { PanelLeft, Plus, Search, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { mockUser } from "@/lib/mock-data";

interface TopBarProps {
  onToggleSidebar?: () => void;
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part.charAt(0))
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function TopBar({ onToggleSidebar }: TopBarProps) {
  return (
    <header className="flex h-16 items-center gap-2 border-b px-4">
      {onToggleSidebar && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
          aria-controls="dashboard-sidebar"
        >
          <PanelLeft />
        </Button>
      )}
      <div className="relative min-w-0 flex-1 sm:max-w-sm">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          type="search"
          placeholder="Search your stash..."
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
        <Button type="button" aria-label="New item">
          <Plus />
          <span className="hidden sm:inline">New item</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Settings"
          title="Settings"
        >
          <SlidersHorizontal />
        </Button>
        <button
          type="button"
          aria-label="Account"
          title={`${mockUser.name} (${mockUser.email})`}
          className="rounded-full transition-opacity hover:opacity-80"
        >
          <Avatar className="size-9">
            <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">
              {initials(mockUser.name)}
            </AvatarFallback>
          </Avatar>
        </button>
      </div>
    </header>
  );
}

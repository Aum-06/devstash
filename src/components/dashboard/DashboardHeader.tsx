"use client";

import { ChevronDown, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

interface DashboardHeaderProps {
  userName?: string | null;
}

export function DashboardHeader({ userName }: DashboardHeaderProps) {
  // Computed during render from the viewer's local time. The server render
  // may use a different hour (e.g. UTC), so hydration mismatch is suppressed
  // and the client value wins.
  const greeting = greetingForHour(new Date().getHours());

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">
          WORKSPACE / OVERVIEW
        </p>
        <h1
          suppressHydrationWarning
          className="mt-2 text-3xl font-bold tracking-tight"
        >
          {greeting}
          {userName ? `, ${userName}` : ""}.
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your developer knowledge, right where you left it.
        </p>
      </div>
      <Button type="button" className="rounded-xl">
        <Plus />
        New item
        <ChevronDown />
      </Button>
    </div>
  );
}

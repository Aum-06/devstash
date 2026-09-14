import { ChevronDown, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

export function DashboardHeader() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">
          WORKSPACE / OVERVIEW
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Good morning, Aum.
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

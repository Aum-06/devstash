import { Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function TopBar() {
  return (
    <header className="flex h-16 items-center gap-4 border-b px-4">
      <div className="relative w-full max-w-sm">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          type="search"
          placeholder="Search your stash..."
          className="pl-9"
        />
      </div>
      <div className="ml-auto">
        <Button type="button">
          <Plus />
          New item
        </Button>
      </div>
    </header>
  );
}

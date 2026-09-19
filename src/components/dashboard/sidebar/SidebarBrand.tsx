import type { ReactNode } from "react";

interface SidebarBrandProps {
  collapsed: boolean;
  headerAction?: ReactNode;
}

export function SidebarBrand({ collapsed, headerAction }: SidebarBrandProps) {
  return (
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
          <p className="truncate text-xs text-muted-foreground">Your second brain</p>
        </div>
      )}
      {headerAction}
    </div>
  );
}

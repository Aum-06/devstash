import { ChevronDown, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const SECTION_ICON_BUTTON_CLASS =
  "flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent/50 hover:text-accent-foreground disabled:opacity-50";

interface SidebarSectionHeaderProps {
  title: string;
  collapsed: boolean;
  expanded: boolean;
  onToggle: () => void;
}

export function SidebarSectionHeader({ title, collapsed, expanded, onToggle }: SidebarSectionHeaderProps) {
  if (collapsed) return null;
  return (
    <div className={cn("mt-4 flex items-center gap-1 px-2", !collapsed && "min-h-9")}>
      <p className={cn("flex-1 text-xs font-semibold tracking-widest text-muted-foreground", collapsed && "sr-only")}>
        {title}
      </p>
      <button
        type="button"
        aria-label={`New ${title.toLowerCase().slice(0, -1)}`}
        title="Coming soon"
        disabled
        aria-disabled="true"
        className={SECTION_ICON_BUTTON_CLASS}
      >
        <Plus aria-hidden="true" className="size-4" />
      </button>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={expanded ? `Collapse ${title.toLowerCase()}` : `Expand ${title.toLowerCase()}`}
        className={SECTION_ICON_BUTTON_CLASS}
      >
        <ChevronDown
          aria-hidden="true"
          className={cn("size-4 transition-transform duration-200", !expanded && "-rotate-90")}
        />
      </button>
    </div>
  );
}

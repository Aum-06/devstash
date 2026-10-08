"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

import type { CollectionOption } from "@/lib/db/collections";
import { cn } from "@/lib/utils";

interface CollectionDropdownProps {
  /** Base id — label and inputs derive unique ids from it. */
  id: string;
  options: CollectionOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
}

/**
 * Trigger summary for the collections dropdown. Names are shown when every
 * selected id resolves and at most two are picked — otherwise a count, so
 * stale ids (missing from `options`) never render as partial info.
 */
export function getCollectionDropdownLabel(
  options: CollectionOption[],
  selected: string[],
): string {
  if (selected.length === 0) return "Select collections…";
  const names = selected.map(
    (id) => options.find((option) => option.id === id)?.name,
  );
  if (names.length <= 2 && names.every((name) => name !== undefined)) {
    return (names as string[]).join(", ");
  }
  return `${selected.length} selected`;
}

/**
 * Multi-select collections dropdown for the item drawer edit form (the
 * drawer is too narrow for the scrollable checkbox list used in the
 * wider new-item dialog). Selected ids absent from `options` (stale picker
 * data) stay selected — toggling only adds/removes the toggled id, so a
 * failed options fetch never wipes memberships on save.
 */
export function CollectionDropdown({
  id,
  options,
  selected,
  onChange,
  disabled,
}: CollectionDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open ]);

  const toggle = (collectionId: string): void => {
    if (disabled) return;
    onChange(
      selected.includes(collectionId)
        ? selected.filter((current) => current !== collectionId)
        : [...selected, collectionId],
    );
  };

  return (
    <div>
      <span
        id={`${id}-label`}
        className="mb-1.5 block text-xs font-medium tracking-wide text-muted-foreground uppercase"
      >
        Collections <span className="normal-case">(optional)</span>
      </span>
      {options.length === 0 ? (
        <p className="rounded-md border border-dashed px-3 py-2.5 text-sm text-muted-foreground">
          No collections yet — create one first to organize this item.
        </p>
      ) : (
        <div ref={containerRef} className="relative">
          <button
            ref={triggerRef}
            type="button"
            aria-labelledby={`${id}-label`}
            aria-haspopup="listbox"
            aria-expanded={open}
            disabled={disabled}
            onClick={() => setOpen((value) => !value)}
            className="flex w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span
              className={cn(
                "truncate",
                selected.length === 0 && "text-muted-foreground",
              )}
            >
              {getCollectionDropdownLabel(options, selected)}
            </span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform",
                open && "rotate-180",
              )}
            />
          </button>
          {open && (
            <div
              role="listbox"
              aria-multiselectable="true"
              aria-labelledby={`${id}-label`}
              className="absolute inset-x-0 top-full z-50 mt-1.5 max-h-48 space-y-0.5 overflow-y-auto rounded-md border bg-popover p-1.5 shadow-md"
            >
              {options.map((option) => {
                const checked = selected.includes(option.id);
                return (
                  <label
                    key={option.id}
                    htmlFor={`${id}-${option.id}`}
                    aria-selected={checked}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-2 text-sm text-popover-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                      disabled && "cursor-not-allowed opacity-50",
                    )}
                  >
                    <input
                      id={`${id}-${option.id}`}
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggle(option.id)}
                      className="size-4 shrink-0 accent-violet-500"
                    />
                    <span className="truncate">{option.name}</span>
                  </label>
                );
              })}
              {selected.length > 0 && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange([])}
                  className="w-full rounded-sm px-2 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
                >
                  Clear selection
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

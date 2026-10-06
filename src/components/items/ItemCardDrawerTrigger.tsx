"use client";

import type { KeyboardEvent, MouseEvent, ReactNode } from "react";

import { useItemDrawer } from "@/components/items/ItemDrawer";
import type { DashboardItemWithType } from "@/lib/db/items";

/**
 * Clickable wrapper that opens the item drawer. Lives in client-land so the
 * surrounding grid/section can stay a server component. Inner links and
 * buttons (e.g. the card title link) keep working — clicks on them don't
 * open the drawer.
 */
export function ItemCardDrawerTrigger({
  item,
  children,
}: {
  item: DashboardItemWithType;
  children: ReactNode;
}) {
  const { openItem } = useItemDrawer();

  const isInteractive = (target: EventTarget | null): boolean =>
    target instanceof Element && target.closest("a,button") !== null;

  const handleClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (isInteractive(event.target)) return;
    openItem(item);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (isInteractive(event.target)) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    openItem(item);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      aria-label={`Open ${item.title}`}
      className="group h-full cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
    </div>
  );
}

import {
  Code,
  File,
  Image,
  Link as LinkIcon,
  Sparkles,
  StickyNote,
  Terminal,
  type LucideIcon,
} from "lucide-react";

export const ITEM_TYPE_ICONS: Record<string, LucideIcon> = {
  Code,
  Sparkles,
  Terminal,
  StickyNote,
  File,
  Image,
  Link: LinkIcon,
};

/**
 * Format an item-type name as a human label.
 * Replaces the duplicated `pluralLabel` (AppSidebar) + `typeLabel` (here).
 */
export function formatTypeLabel(name: string, options?: { plural?: boolean }): string {
  const base = `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
  if (!options?.plural) return base;
  // Irregular plurals map — extend when custom types require it.
  const irregular: Record<string, string> = {};
  if (irregular[name]) return irregular[name];
  return `${base}s`;
}

/** @deprecated Use formatTypeLabel(name) instead. */
export function typeLabel(name: string): string {
  return formatTypeLabel(name);
}

/** Legacy helper kept for AppSidebar call sites — delegates to formatTypeLabel. */
export function pluralLabel(name: string): string {
  return formatTypeLabel(name, { plural: true });
}

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "narrow" });

/**
 * Human-readable relative time using Intl.RelativeTimeFormat.
 * Covers: seconds -> Just now, minutes, hours, days (Yesterday), weeks, months, years.
 */
export function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return rtf.format(-minutes, "minute");

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return rtf.format(-hours, "hour");

  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return rtf.format(-days, "day");

  const weeks = Math.floor(days / 7);
  if (weeks < 5) return rtf.format(-weeks, "week");

  const months = Math.floor(days / 30);
  if (months < 12) return rtf.format(-months, "month");

  const years = Math.floor(days / 365);
  return rtf.format(-years, "year");
}

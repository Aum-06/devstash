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

import { TIME_THRESHOLDS } from "@/lib/constants";

const ITEM_TYPE_ICON_MAP = {
  Code,
  Sparkles,
  Terminal,
  StickyNote,
  File,
  Image,
  Link: LinkIcon,
} as const;

export type ItemIconName = keyof typeof ITEM_TYPE_ICON_MAP;

export const ITEM_TYPE_ICONS: Record<ItemIconName, LucideIcon> =
  ITEM_TYPE_ICON_MAP;

/**
 * Gold for favorite stars (Tailwind amber-400). Used as a direct SVG
 * fill/stroke value so the color never depends on stylesheet generation.
 */
export const FAVORITE_STAR_GOLD = "#fbbf24" as const;

export function getItemTypeIcon(icon: string): LucideIcon {
  return (
    (ITEM_TYPE_ICON_MAP as Record<string, LucideIcon | undefined>)[icon] ??
    Code
  );
}

/**
 * Format an item-type name as a human label.
 */
export function formatTypeLabel(name: string, options?: { plural?: boolean }): string {
  const base = `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
  if (!options?.plural) return base;
  return `${base}s`;
}

/**
 * Centralized item-type route. Custom/irregular plurals need a `slug`
 * column on ItemType — until then, lowercase + `s`.
 */
export function typeHref(name: string): string {
  return `/items/${name.toLowerCase()}s`;
}

const rtfCache = new Map<string, Intl.RelativeTimeFormat>();

function getRtf(locale: string): Intl.RelativeTimeFormat {
  const cached = rtfCache.get(locale);
  if (cached) return cached;
  const rtf = new Intl.RelativeTimeFormat(locale, {
    numeric: "auto",
    style: "narrow",
  });
  rtfCache.set(locale, rtf);
  return rtf;
}

/**
 * Human-readable relative time using Intl.RelativeTimeFormat.
 * Covers: seconds -> Just now, minutes, hours, days (Yesterday), weeks, months, years.
 */
export function timeAgo(date: Date, locale = "en"): string {
  const rtf = getRtf(locale);
  const seconds = Math.floor(
    (Date.now() - date.getTime()) / TIME_THRESHOLDS.secondMs,
  );
  if (seconds < TIME_THRESHOLDS.minuteSec) return "Just now";

  const minutes = Math.floor(seconds / TIME_THRESHOLDS.minuteSec);
  if (minutes < TIME_THRESHOLDS.hourMin) return rtf.format(-minutes, "minute");

  const hours = Math.floor(minutes / TIME_THRESHOLDS.hourMin);
  if (hours < TIME_THRESHOLDS.dayHour) return rtf.format(-hours, "hour");

  const days = Math.floor(hours / TIME_THRESHOLDS.dayHour);
  if (days === 1) return "Yesterday";
  if (days < TIME_THRESHOLDS.weekDay) return rtf.format(-days, "day");

  const weeks = Math.floor(days / TIME_THRESHOLDS.weekDay);
  if (weeks < TIME_THRESHOLDS.monthWeeks) return rtf.format(-weeks, "week");

  const months = Math.floor(days / TIME_THRESHOLDS.monthDay);
  if (months < 12) return rtf.format(-months, "month");

  const years = Math.floor(days / TIME_THRESHOLDS.yearDay);
  return rtf.format(-years, "year");
}

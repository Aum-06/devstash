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

import { mockItemTypes } from "@/lib/mock-data";

export interface DashboardItemType {
  id: string;
  name: string;
  icon: string;
  color: string;
  isSystem: boolean;
}

export interface DashboardItem {
  id: string;
  title: string;
  description?: string | null;
  isPinned: boolean;
  itemTypeId: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface DashboardCollection {
  id: string;
  name: string;
  description?: string | null;
  isFavorite: boolean;
  itemCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export const ITEM_TYPE_ICONS: Record<string, LucideIcon> = {
  Code,
  Sparkles,
  Terminal,
  StickyNote,
  File,
  Image,
  Link: LinkIcon,
};

const COLLECTION_COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#f97316",
  "#fde047",
  "#6b7280",
  "#ec4899",
  "#10b981",
];

export function collectionColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return COLLECTION_COLORS[hash % COLLECTION_COLORS.length];
}

export function getItemType(itemTypeId: string): DashboardItemType {
  const found = (mockItemTypes as DashboardItemType[]).find(
    (type) => type.id === itemTypeId,
  );
  return (
    found ?? {
      id: itemTypeId,
      name: "snippet",
      icon: "Code",
      color: "#3b82f6",
      isSystem: true,
    }
  );
}

export function typeLabel(name: string): string {
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
}

export function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

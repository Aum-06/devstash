"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Check,
  Copy,
  Code,
  ExternalLink,
  FileText,
  Folder,
  Pencil,
  Pin,
  Star,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  FAVORITE_STAR_GOLD,
  ITEM_TYPE_ICONS,
  formatTypeLabel,
  timeAgo,
  type ItemIconName,
} from "@/components/dashboard/dashboard-helpers";
import { sanitizeColor } from "@/lib/constants";
import type { DashboardItemWithType, ItemDetail } from "@/lib/db/items";
import { logger } from "@/lib/logger";
import { cn } from "@/lib/utils";

type DrawerStatus = "loading" | "ready" | "error";

interface DrawerSelection {
  id: string;
  initial: DashboardItemWithType;
}

interface ItemDrawerContextValue {
  openItem: (item: DashboardItemWithType) => void;
  closeItem: () => void;
}

const ItemDrawerContext = createContext<ItemDrawerContextValue | null>(null);

export function useItemDrawer(): ItemDrawerContextValue {
  const value = useContext(ItemDrawerContext);
  if (!value) throw new Error("useItemDrawer must be used inside ItemDrawerProvider");
  return value;
}

/** Wire format: dates arrive as ISO strings, converted back to Date. */
type ItemDetailJson = Omit<ItemDetail, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

function parseItemDetail(json: ItemDetailJson): ItemDetail {
  return {
    ...json,
    createdAt: new Date(json.createdAt),
    updatedAt: new Date(json.updatedAt),
  };
}

async function fetchItemDetail(id: string, signal: AbortSignal): Promise<ItemDetail> {
  const response = await fetch(`/api/items/${id}`, { signal });
  if (!response.ok) throw new Error(`Item fetch failed: ${response.status}`);
  const body = (await response.json()) as { success: boolean; item?: ItemDetailJson };
  if (!body.success || !body.item) throw new Error("Item not found");
  return parseItemDetail(body.item);
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isExternalHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function ItemDrawerProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<DrawerSelection | null>(null);
  const [detail, setDetail] = useState<ItemDetail | null>(null);
  const [status, setStatus] = useState<DrawerStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const cacheRef = useRef(new Map<string, ItemDetail>());
  const requestRef = useRef(0);

  const openItem = useCallback((item: DashboardItemWithType) => {
    requestRef.current += 1;
    const cached = cacheRef.current.get(item.id) ?? null;
    setSelection({ id: item.id, initial: item });
    setDetail(cached);
    setStatus(cached ? "ready" : "loading");
  }, []);

  const closeItem = useCallback(() => {
    requestRef.current += 1;
    setSelection(null);
  }, []);

  const retry = useCallback(() => {
    if (!selection) return;
    cacheRef.current.delete(selection.id);
    requestRef.current += 1;
    setStatus("loading");
    setAttempt((value) => value + 1);
  }, [selection]);

  useEffect(() => {
    if (!selection) return;
    const cached = cacheRef.current.get(selection.id);
    if (cached) {
      setDetail(cached);
      setStatus("ready");
      return;
    }
    const current = requestRef.current;
    const controller = new AbortController();
    setStatus("loading");
    fetchItemDetail(selection.id, controller.signal)
      .then((item) => {
        if (requestRef.current !== current) return;
        cacheRef.current.set(selection.id, item);
        setDetail(item);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || requestRef.current !== current) return;
        logger.error("Item drawer fetch failed", error);
        setStatus("error");
      });
    return () => controller.abort();
  }, [selection, attempt]);

  return (
    <ItemDrawerContext.Provider value={{ openItem, closeItem }}>
      {children}
      {selection && (
        <ItemDrawerSheet
          selection={selection}
          detail={detail}
          status={status}
          onClose={closeItem}
          onRetry={retry}
        />
      )}
    </ItemDrawerContext.Provider>
  );
}

function ItemDrawerSheet({
  selection,
  detail,
  status,
  onClose,
  onRetry,
}: {
  selection: DrawerSelection;
  detail: ItemDetail | null;
  status: DrawerStatus;
  onClose: () => void;
  onRetry: () => void;
}) {
  const view = detail ?? selection.initial;
  const Icon = ITEM_TYPE_ICONS[view.itemType.icon as ItemIconName] ?? Code;
  const safeColor = sanitizeColor(view.itemType.color);

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="gap-0 p-0 sm:max-w-md">
        <div className="border-b px-6 py-4 pr-12">
          <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">
            ITEM PREVIEW
          </p>
          <SheetTitle className="sr-only">{view.title}</SheetTitle>
          <ItemToolbar
            isFavorite={view.isFavorite}
            isPinned={view.isPinned}
            copyText={
              detail
                ? (detail.content ?? detail.url ?? detail.title)
                : selection.initial.title
            }
          />
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <span className="flex items-center gap-1.5">
            <Icon
              aria-hidden="true"
              className="size-4"
              style={safeColor ? { color: safeColor } : undefined}
            />
            <Badge
              variant="outline"
              className="border-0 bg-transparent p-0 text-[13px] font-medium"
              style={safeColor ? { color: safeColor } : undefined}
            >
              {formatTypeLabel(view.itemType.name)}
            </Badge>
          </span>
          {status === "error" ? (
            <ItemDrawerError onRetry={onRetry} />
          ) : status === "loading" || !detail ? (
            <ItemDrawerSkeleton
              title={selection.initial.title}
              description={selection.initial.description}
            />
          ) : (
            <ItemDetailBody detail={detail} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ItemDetailBody({ detail }: { detail: ItemDetail }) {
  const collectionNames = detail.collections.map((c) => c.name);
  return (
    <div>
      <h2 className="mt-3 text-xl font-bold leading-tight">{detail.title}</h2>
      <p className="mt-2 flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <Folder aria-hidden="true" className="size-4 shrink-0" />
        <span className="truncate">
          {collectionNames.length > 0 ? collectionNames.join(", ") : "Uncategorized"}
        </span>
        <span aria-hidden="true">·</span>
        <span className="shrink-0">{timeAgo(detail.updatedAt)}</span>
      </p>
      {detail.description && (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {detail.description}
        </p>
      )}
      {detail.content ? (
        <div className="mt-4 overflow-hidden rounded-xl border">
          <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <span aria-hidden="true" className="flex gap-1">
              <span className="size-1.5 rounded-full bg-muted-foreground/50" />
              <span className="size-1.5 rounded-full bg-muted-foreground/50" />
              <span className="size-1.5 rounded-full bg-muted-foreground/50" />
            </span>
            <span className="ml-auto">
              {detail.language ?? formatTypeLabel(detail.itemType.name)}
              {detail.tags.length > 0 &&
                ` · ${detail.tags.length} ${detail.tags.length === 1 ? "tag" : "tags"}`}
            </span>
          </div>
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap p-3 text-[13px] leading-relaxed">
            {detail.content}
          </pre>
        </div>
      ) : null}
      {detail.url ? (
        isExternalHttpUrl(detail.url) ? (
          <a
            href={detail.url}
            target="_blank"
            rel="noreferrer"
            className="mt-4 flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">{detail.url}</span>
          </a>
        ) : (
          <p className="mt-4 truncate rounded-xl border px-3 py-2.5 text-sm text-muted-foreground">
            {detail.url}
          </p>
        )
      ) : null}
      {detail.fileName || detail.fileUrl ? (
        <p className="mt-4 flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm">
          <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{detail.fileName ?? detail.fileUrl}</span>
          {detail.fileSize != null && (
            <span className="ml-auto shrink-0 text-xs text-muted-foreground">
              {formatFileSize(detail.fileSize)}
            </span>
          )}
        </p>
      ) : null}
      {detail.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {detail.tags.map((tag) => (
            <Badge key={tag.id} variant="secondary" className="rounded-lg">
              #{tag.name}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

function ItemDrawerSkeleton({
  title,
  description,
}: {
  title: string;
  description: string | null;
}) {
  return (
    <div aria-label="Loading item details">
      <h2 className="mt-3 text-xl font-bold leading-tight">{title}</h2>
      {description && (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{description}</p>
      )}
      <div className="mt-4 space-y-2">
        <div className="h-3 animate-pulse rounded bg-muted" />
        <div className="h-3 w-5/6 animate-pulse rounded bg-muted" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
      </div>
      <div className="mt-4 h-32 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}

function ItemDrawerError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mt-6 text-center">
      <p className="text-sm font-medium">Couldn&apos;t load this item</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Something went wrong while fetching the full details.
      </p>
      <Button type="button" variant="outline" size="sm" className="mt-4" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path below.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
}

function ToolbarButton({
  label,
  upcoming,
  onClick,
  className,
  children,
}: {
  label: string;
  upcoming?: boolean;
  onClick?: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        "size-8 rounded-lg",
        upcoming && "cursor-not-allowed hover:bg-transparent",
        className,
      )}
      title={upcoming ? "Coming soon" : undefined}
      aria-label={label}
      aria-disabled={upcoming || undefined}
      onClick={upcoming ? (event) => event.preventDefault() : onClick}
    >
      {children}
    </Button>
  );
}

function ItemToolbar({
  isFavorite,
  isPinned,
  copyText,
}: {
  isFavorite: boolean;
  isPinned: boolean;
  copyText: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const handleCopy = async (): Promise<void> => {
    if (!(await copyToClipboard(copyText))) return;
    setCopied(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mt-3 flex items-center gap-1 rounded-xl border bg-muted/30 p-1">
      <ToolbarButton
        label={isFavorite ? "Favorited (coming soon)" : "Favorite (coming soon)"}
        upcoming
      >
        <Star
          aria-hidden="true"
          fill={isFavorite ? FAVORITE_STAR_GOLD : "none"}
          stroke={isFavorite ? FAVORITE_STAR_GOLD : "currentColor"}
          className={cn(!isFavorite && "text-foreground/70")}
        />
      </ToolbarButton>
      <ToolbarButton
        label={isPinned ? "Pinned (coming soon)" : "Pin item (coming soon)"}
        upcoming
      >
        <Pin
          aria-hidden="true"
          className={cn(
            isPinned ? "fill-violet-400 text-violet-400" : "text-foreground/70",
          )}
        />
      </ToolbarButton>
      <ToolbarButton label={copied ? "Copied" : "Copy contents"} onClick={handleCopy}>
        {copied ? (
          <Check aria-hidden="true" className="text-emerald-400" />
        ) : (
          <Copy aria-hidden="true" className="text-foreground/70" />
        )}
      </ToolbarButton>
      <ToolbarButton label="Edit item (coming soon)" upcoming>
        <Pencil aria-hidden="true" className="text-foreground/70" />
      </ToolbarButton>
      <ToolbarButton
        label="Delete item (coming soon)"
        upcoming
        className="ml-auto hover:text-red-400"
      >
        <Trash2 aria-hidden="true" className="text-red-400/80" />
      </ToolbarButton>
    </div>
  );
}

import Link from "next/link";
import { ChevronDown, Code, Pin, Star, Tag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  FAVORITE_STAR_GOLD,
  ITEM_TYPE_ICONS,
  formatTypeLabel,
  timeAgo,
  typeHref,
  type ItemIconName,
} from "@/components/dashboard/dashboard-helpers";
import { getRecentItems, type DashboardItemWithType } from "@/lib/db/items";
import { getCardCopyText } from "@/lib/item-copy";
import { CopyItemButton } from "@/components/items/CopyItemButton";
import { ItemCardDrawerTrigger } from "@/components/items/ItemCardDrawerTrigger";
import { sanitizeColor } from "@/lib/constants";
import { cn } from "@/lib/utils";

function RecentCard({ item }: { item: DashboardItemWithType }) {
  const itemType = item.itemType;
  const Icon = ITEM_TYPE_ICONS[itemType.icon as ItemIconName] ?? Code;
  const safeColor = sanitizeColor(itemType.color);

  return (
    <Card
      className="h-full gap-0 rounded-2xl border-l-4 py-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
      style={safeColor ? { borderLeftColor: safeColor } : undefined}
    >
      <CardContent className="flex h-full flex-col px-5">
        <div className="flex items-center justify-between">
          <Link
            href={typeHref(itemType.name)}
            aria-label={formatTypeLabel(itemType.name, { plural: true })}
            className="flex items-center gap-1.5 rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Icon aria-hidden="true" className="size-4" style={safeColor ? { color: safeColor } : undefined} />
            <Badge
              variant="outline"
              className="border-0 bg-transparent p-0 text-[13px] font-medium"
              style={safeColor ? { color: safeColor } : undefined}
            >
              {formatTypeLabel(itemType.name)}
            </Badge>
          </Link>
          <span className="flex items-center gap-1">
            <CopyItemButton text={getCardCopyText(item)} label={item.title} />
            <Pin
              aria-hidden="true"
              className={cn("size-5", item.isPinned ? "fill-violet-400 text-violet-400" : "text-muted-foreground")}
            />
            <span className="sr-only">{item.isPinned ? "Pinned" : "Not pinned"}</span>
            <Star
              aria-hidden="true"
              fill={item.isFavorite ? FAVORITE_STAR_GOLD : "none"}
              stroke={item.isFavorite ? FAVORITE_STAR_GOLD : "currentColor"}
              className={cn("size-5", !item.isFavorite && "text-muted-foreground")}
            />
            <span className="sr-only">{item.isFavorite ? "Favorite" : "Not favorite"}</span>
          </span>
        </div>
        <CardTitle className="mt-4 text-[15px] leading-snug">
          <span className="underline-offset-4 group-hover:underline">{item.title}</span>
        </CardTitle>
        {item.description && <CardDescription className="mt-2 line-clamp-3 leading-relaxed">{item.description}</CardDescription>}
        <div className="mt-auto pt-4">
          <Separator className="mb-4" />
          <div className="flex items-center justify-between text-[13px] text-muted-foreground">
            <span className="truncate">{item.collectionName ?? "Uncategorized"}</span>
            <span className="shrink-0 pl-2">{timeAgo(item.updatedAt)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export async function RecentItemsSection({ userId }: { userId: string }) {
  const recentItems = await getRecentItems(userId);

  if (recentItems.length === 0) {
    return (
      <section aria-label="Recent items">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Recent items</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Your latest saved knowledge</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl"
              disabled
              title="Coming soon"
              aria-label="Filter by collection (coming soon)"
            >
              All collections
              <ChevronDown aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Filter by tags (coming soon)"
              title="Coming soon"
              className="rounded-xl"
              disabled
            >
              <Tag aria-hidden="true" />
            </Button>
          </div>
        </div>
        <Card className="mt-4 rounded-2xl border-dashed">
          <CardContent className="px-5 py-8 text-center">
            <Tag aria-hidden="true" className="mx-auto size-6 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No items yet</p>
            <CardDescription className="mt-1">Create your first item to get started.</CardDescription>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section aria-label="Recent items">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Recent items</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Your latest saved knowledge</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            disabled
            title="Coming soon"
            aria-label="Filter by collection (coming soon)"
          >
            All collections
            <ChevronDown aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Filter by tags (coming soon)"
            title="Coming soon"
            className="rounded-xl"
            disabled
          >
            <Tag aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
          {recentItems.map((item) => (
            <ItemCardDrawerTrigger key={item.id} item={item}>
              <RecentCard item={item} />
            </ItemCardDrawerTrigger>
          ))}
      </div>
    </section>
  );
}

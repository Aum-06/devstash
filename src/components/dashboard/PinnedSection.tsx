import Link from "next/link";
import { ArrowUpRight, Code, Pin, Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import {
  FAVORITE_STAR_GOLD,
  ITEM_TYPE_ICONS,
  formatTypeLabel,
  timeAgo,
  typeHref,
  type ItemIconName,
} from "@/components/dashboard/dashboard-helpers";
import { getPinnedItems, type DashboardItemWithType } from "@/lib/db/items";
import { getCardCopyText } from "@/lib/item-copy";
import { CopyItemButton } from "@/components/items/CopyItemButton";
import { ItemCardDrawerTrigger } from "@/components/items/ItemCardDrawerTrigger";
import { sanitizeColor } from "@/lib/constants";
import { cn } from "@/lib/utils";

function PinnedCard({ item }: { item: DashboardItemWithType }) {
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
            <Pin aria-hidden="true" className="size-5 fill-violet-400 text-violet-400" />
            <span className="sr-only">Pinned</span>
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
        <div className="mt-auto flex items-center justify-between pt-4 text-[13px] text-muted-foreground">
          <span className="truncate">{item.collectionName ?? "Uncategorized"}</span>
          <span className="shrink-0 pl-2">{timeAgo(item.updatedAt)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export async function PinnedSection({ userId }: { userId: string }) {
  const pinnedItems = await getPinnedItems(userId);

  if (pinnedItems.length === 0) {
    return (
      <section aria-label="Pinned items">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Pinned items</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Your most important references, always within reach</p>
          </div>
          <Button type="button" variant="ghost" size="sm" disabled title="Coming soon" aria-label="View all pinned items (coming soon)">
            View all
            <ArrowUpRight aria-hidden="true" />
          </Button>
        </div>
        <Card className="mt-4 rounded-2xl border-dashed">
          <CardContent className="px-5 py-8 text-center">
            <Pin aria-hidden="true" className="mx-auto size-6 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No pinned items yet</p>
            <CardDescription className="mt-1">Pin your most important references to keep them close.</CardDescription>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section aria-label="Pinned items">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Pinned items</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Your most important references, always within reach</p>
        </div>
        <Button type="button" variant="ghost" size="sm" disabled title="Coming soon" aria-label="View all pinned items (coming soon)">
          View all
          <ArrowUpRight aria-hidden="true" />
        </Button>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {pinnedItems.map((item) => (
            <ItemCardDrawerTrigger key={item.id} item={item}>
              <PinnedCard item={item} />
            </ItemCardDrawerTrigger>
          ))}
      </div>
    </section>
  );
}

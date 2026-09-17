import { ArrowUpRight, Code, Pin, Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import {
  ITEM_TYPE_ICONS,
  timeAgo,
  typeLabel,
} from "@/components/dashboard/dashboard-helpers";
import {
  getPinnedItems,
  type DashboardItemWithType,
} from "@/lib/db/items";
import { cn } from "@/lib/utils";

function PinnedCard({ item }: { item: DashboardItemWithType }) {
  const itemType = item.itemType;
  const Icon = ITEM_TYPE_ICONS[itemType.icon] ?? Code;

  return (
    <Card
      className="gap-0 rounded-2xl py-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
      style={{ borderColor: `${itemType.color}66` }}
    >
      <CardContent className="px-5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Icon className="size-4" style={{ color: itemType.color }} />
            <Badge
              variant="outline"
              className="border-0 bg-transparent p-0 text-[13px] font-medium"
              style={{ color: itemType.color }}
            >
              {typeLabel(itemType.name)}
            </Badge>
          </span>
          <Pin className="size-5 fill-violet-400 text-violet-400" />
          <Star
            className={cn(
              "size-5",
              item.isFavorite
                ? "fill-amber-400 text-amber-400"
                : "text-muted-foreground",
            )}
          />
        </div>
        <CardTitle className="mt-4 text-[15px] leading-snug">
          {item.title}
        </CardTitle>
        <div className="mt-4 flex items-center justify-between text-[13px] text-muted-foreground">
          <span className="truncate">
            {item.collectionName ?? "Uncategorized"}
          </span>
          <span className="shrink-0 pl-2">{timeAgo(item.updatedAt)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export async function PinnedSection() {
  const pinnedItems = await getPinnedItems(6);

  if (pinnedItems.length === 0) {
    return null;
  }

  return (
    <section aria-label="Pinned items">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Pinned items</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Your most important references, always within reach
          </p>
        </div>
        <Button type="button" variant="ghost" size="sm">
          View all
          <ArrowUpRight />
        </Button>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {pinnedItems.map((item) => (
          <PinnedCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}

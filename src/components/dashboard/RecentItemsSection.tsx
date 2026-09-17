import { ChevronDown, Code, Pin, Star, Tag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  ITEM_TYPE_ICONS,
  timeAgo,
  typeLabel,
} from "@/components/dashboard/dashboard-helpers";
import {
  getRecentItems,
  type DashboardItemWithType,
} from "@/lib/db/items";
import { cn } from "@/lib/utils";

function RecentCard({ item }: { item: DashboardItemWithType }) {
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
          <Pin
            className={cn(
              "size-5",
              item.isPinned
                ? "fill-violet-400 text-violet-400"
                : "text-muted-foreground",
            )}
          />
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
        {item.description && (
          <CardDescription className="mt-2 line-clamp-3 leading-relaxed">
            {item.description}
          </CardDescription>
        )}
        <Separator className="my-4" />
        <div className="flex items-center justify-between text-[13px] text-muted-foreground">
          <span className="truncate">
            {item.collectionName ?? "Uncategorized"}
          </span>
          <span className="shrink-0 pl-2">{timeAgo(item.updatedAt)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export async function RecentItemsSection() {
  const recentItems = await getRecentItems(10);

  return (
    <section aria-label="Recent items">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Recent items</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Your latest saved knowledge
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
          >
            All collections
            <ChevronDown />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Filter by tags"
            title="Filter by tags"
            className="rounded-xl"
          >
            <Tag />
          </Button>
        </div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {recentItems.map((item) => (
          <RecentCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}

import { ChevronDown, Code, Pin, Tag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { mockCollections, mockItems } from "@/lib/mock-data";
import {
  ITEM_TYPE_ICONS,
  getItemType,
  timeAgo,
  typeLabel,
  type DashboardItem,
} from "@/components/dashboard/dashboard-helpers";
import { cn } from "@/lib/utils";

function collectionNameForItem(index: number): string {
  const collections = [...mockCollections].sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime(),
  );
  return collections[index % collections.length]?.name ?? "Uncategorized";
}

function RecentCard({ item, index }: { item: DashboardItem; index: number }) {
  const itemType = getItemType(item.itemTypeId);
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
          <span className="truncate">{collectionNameForItem(index)}</span>
          <span className="shrink-0 pl-2">{timeAgo(item.updatedAt)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export function RecentItemsSection() {
  const recentItems = [...(mockItems as DashboardItem[])]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 10);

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
        {recentItems.map((item, index) => (
          <RecentCard key={item.id} item={item} index={index} />
        ))}
      </div>
    </section>
  );
}

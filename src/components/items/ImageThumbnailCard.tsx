import { Card, CardContent } from "@/components/ui/card";
import { timeAgo } from "@/components/dashboard/dashboard-helpers";
import type { DashboardItemWithType } from "@/lib/db/items";
import { getCardCopyText } from "@/lib/item-copy";
import { CopyItemButton } from "@/components/items/CopyItemButton";

/**
 * Gallery card for `image` items on `/items/images`. Replaces the text
 * `ItemCard` with a 16:9 thumbnail (`aspect-video` + `object-cover`) and a
 * subtle hover zoom. The image is served through the ownership-scoped
 * download proxy, so no `fileUrl` needs to leak to the client.
 */
export function ImageThumbnailCard({ item }: { item: DashboardItemWithType }) {
  return (
    <Card className="h-full gap-0 overflow-hidden rounded-2xl py-0 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl">
      <div className="aspect-video w-full overflow-hidden bg-muted/30">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/items/${item.id}/download?disposition=inline`}
          alt={item.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <CardContent className="px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium leading-snug">{item.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">{timeAgo(item.updatedAt)}</p>
          </div>
          <CopyItemButton text={getCardCopyText(item)} label={item.title} />
        </div>
      </CardContent>
    </Card>
  );
}

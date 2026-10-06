import Link from "next/link";
import { ArrowUpRight, Code, FolderPlus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import {
  ITEM_TYPE_ICONS,
  formatTypeLabel,
  type ItemIconName,
} from "@/components/dashboard/dashboard-helpers";
import { getRecentCollections, type DashboardCollectionWithTypes } from "@/lib/db/collections";
import { sanitizeColor } from "@/lib/constants";

function CollectionCard({ collection }: { collection: DashboardCollectionWithTypes }) {
  const safeDominant = sanitizeColor(collection.dominantColor);
  return (
    <Card
      className="gap-0 rounded-2xl border-l-4 py-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
      style={safeDominant ? { borderLeftColor: safeDominant } : undefined}
    >
      <CardContent className="px-5">
        <div className="flex items-center gap-2">
          <span
            className="size-2 shrink-0 rounded-full bg-muted-foreground"
            style={safeDominant ? { backgroundColor: safeDominant } : undefined}
            aria-hidden="true"
          />
          <CardTitle className="min-w-0 flex-1 truncate text-base">
            <Link
              href={`/collections/${collection.id}`}
              className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              {collection.name}
            </Link>
          </CardTitle>
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </div>
        <CardDescription className="mt-1">{collection.itemCount} items</CardDescription>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          {collection.types.map((type) => {
            const Icon = ITEM_TYPE_ICONS[type.icon as ItemIconName] ?? Code;
            const safeColor = sanitizeColor(type.color);
            return (
              <span key={type.id} className="flex items-center gap-1.5">
                <Icon aria-hidden="true" className="size-3.5" style={safeColor ? { color: safeColor } : undefined} />
                <Badge
                  variant="outline"
                  className="border-0 bg-transparent p-0 text-[13px] font-medium"
                  style={safeColor ? { color: safeColor } : undefined}
                >
                  {formatTypeLabel(type.name)}
                </Badge>
              </span>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export async function CollectionsSection({ userId }: { userId: string }) {
  const recentCollections = await getRecentCollections(userId);

  if (recentCollections.length === 0) {
    return (
      <section aria-label="Collections">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Collections</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Organize your best resources</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled
            title="Coming soon"
            aria-label="New collection (coming soon)"
          >
            <FolderPlus aria-hidden="true" />
            New collection
          </Button>
        </div>
        <Card className="mt-4 rounded-2xl border-dashed">
          <CardContent className="px-5 py-8 text-center">
            <FolderPlus aria-hidden="true" className="mx-auto size-6 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No collections yet</p>
            <CardDescription className="mt-1">Create your first collection to organize your stash.</CardDescription>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section aria-label="Collections">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Collections</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Organize your best resources</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled
          title="Coming soon"
          aria-label="New collection (coming soon)"
        >
          <FolderPlus aria-hidden="true" />
          New collection
        </Button>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {recentCollections.map((collection) => (
          <CollectionCard key={collection.id} collection={collection} />
        ))}
      </div>
    </section>
  );
}

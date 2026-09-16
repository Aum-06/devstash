import { ArrowUpRight, Code, FolderPlus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import {
  ITEM_TYPE_ICONS,
  typeLabel,
} from "@/components/dashboard/dashboard-helpers";
import {
  getRecentCollections,
  type DashboardCollectionWithTypes,
} from "@/lib/db/collections";

function CollectionCard({
  collection,
}: {
  collection: DashboardCollectionWithTypes;
}) {
  return (
    <Card
      className="gap-0 rounded-2xl py-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
      style={
        collection.dominantColor
          ? { borderColor: `${collection.dominantColor}66` }
          : undefined
      }
    >
      <CardContent className="px-5">
        <div className="flex items-center gap-2">
          <span
            className="size-2 shrink-0 rounded-full"
            style={
              collection.dominantColor
                ? { backgroundColor: collection.dominantColor }
                : undefined
            }
            aria-hidden="true"
          />
          <CardTitle className="min-w-0 flex-1 truncate text-base">
            {collection.name}
          </CardTitle>
          <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
        </div>
        <CardDescription className="mt-1">
          {collection.itemCount} items
        </CardDescription>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          {collection.types.map((type) => {
            const Icon = ITEM_TYPE_ICONS[type.icon] ?? Code;
            return (
              <span key={type.id} className="flex items-center gap-1.5">
                <Icon className="size-3.5" style={{ color: type.color }} />
                <Badge
                  variant="outline"
                  className="border-0 bg-transparent p-0 text-[13px] font-medium"
                  style={{ color: type.color }}
                >
                  {typeLabel(type.name)}
                </Badge>
              </span>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export async function CollectionsSection() {
  const recentCollections = await getRecentCollections(6);

  return (
    <section aria-label="Collections">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Collections</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Organize your best resources
          </p>
        </div>
        <Button type="button" variant="ghost" size="sm">
          <FolderPlus />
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

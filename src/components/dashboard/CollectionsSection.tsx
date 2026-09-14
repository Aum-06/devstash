import { ArrowUpRight, Code, FolderPlus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { mockCollections, mockItemTypes } from "@/lib/mock-data";
import {
  ITEM_TYPE_ICONS,
  collectionColor,
  typeLabel,
  type DashboardCollection,
} from "@/components/dashboard/dashboard-helpers";

function typesForCollection(collectionId: string) {
  let hash = 0;
  for (let i = 0; i < collectionId.length; i += 1) {
    hash = (hash * 31 + collectionId.charCodeAt(i)) >>> 0;
  }
  const count = (hash % 2) + 1;
  const start = hash % mockItemTypes.length;
  return Array.from(
    { length: count },
    (_, i) => mockItemTypes[(start + i) % mockItemTypes.length],
  );
}

function CollectionCard({ collection }: { collection: DashboardCollection }) {
  const types = typesForCollection(collection.id);

  return (
    <Card className="gap-0 rounded-2xl py-5 transition-shadow hover:shadow-lg">
      <CardContent className="px-5">
        <div className="flex items-center gap-2">
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: collectionColor(collection.id) }}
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
          {types.map((type) => {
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

export function CollectionsSection() {
  const recentCollections = [...(mockCollections as DashboardCollection[])]
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 4);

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

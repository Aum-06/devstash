import { notFound, redirect } from "next/navigation";
import { Code, Plus } from "lucide-react";

import { auth } from "@/auth";
import { FileRow } from "@/components/items/FileRow";
import { ItemCard } from "@/components/items/ItemCard";
import { ImageThumbnailCard } from "@/components/items/ImageThumbnailCard";
import { ItemCardDrawerTrigger } from "@/components/items/ItemCardDrawerTrigger";
import { ItemCreateButton } from "@/components/items/ItemCreateDialog";
import { Card, CardContent, CardDescription } from "@/components/ui/card";
import {
  ITEM_TYPE_ICONS,
  formatTypeLabel,
  type ItemIconName,
} from "@/components/dashboard/dashboard-helpers";
import { getItemTypeByParam, normalizeItemTypeParam } from "@/lib/db/item-types";
import { getItemsByType } from "@/lib/db/items";
import { sanitizeColor } from "@/lib/constants";
import { isCreatableItemType } from "@/lib/item-create";

export const dynamic = "force-dynamic";

interface ItemsByTypePageProps {
  params: Promise<{ type: string }>;
}

export async function generateMetadata({ params }: ItemsByTypePageProps) {
  const { type } = await params;
  const label = formatTypeLabel(normalizeItemTypeParam(type), { plural: true });
  return {
    title: `${label} — DevStash`,
    description: `All your ${label.toLowerCase()} in one place.`,
  };
}

function TypeIcon({
  icon,
  color,
  className,
}: {
  icon: string;
  color?: string | null;
  className?: string;
}) {
  const Icon = ITEM_TYPE_ICONS[icon as ItemIconName] ?? Code;
  const safeColor = sanitizeColor(color);
  return (
    <Icon
      aria-hidden="true"
      className={className}
      style={safeColor ? { color: safeColor } : undefined}
    />
  );
}

export default async function ItemsByTypePage({ params }: ItemsByTypePageProps) {
  // Every items query is scoped to this id, so each user only ever
  // sees their own items.
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/sign-in");
  }

  const { type } = await params;
  const itemType = await getItemTypeByParam(userId, type);
  if (!itemType) {
    notFound();
  }

  const items = await getItemsByType(userId, itemType.id);
  const typeName = itemType.name.toLowerCase();
  const isImageType = typeName === "image";
  const isFileType = typeName === "file";
  const plural = formatTypeLabel(itemType.name, { plural: true });
  const pluralLower = plural.toLowerCase();
  const singularLower = formatTypeLabel(itemType.name).toLowerCase();

  return (
    <section aria-label={`${plural} items`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">LIBRARY</p>
          <h1 className="mt-2 flex items-center gap-2 text-3xl font-bold tracking-tight">
            <TypeIcon icon={itemType.icon} color={itemType.color} className="size-7" />
            {plural}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {items.length === 1 ? `1 ${singularLower}` : `${items.length} ${pluralLower}`} in your stash.
          </p>
        </div>
        {items.length > 0 && isCreatableItemType(itemType.name) && (
          <ItemCreateButton defaultType={itemType.name} className="mt-1 shrink-0">
            <Plus aria-hidden="true" />
            New {singularLower}
          </ItemCreateButton>
        )}
      </div>

      {items.length === 0 ? (
        <Card className="mt-4 rounded-2xl border-dashed">
          <CardContent className="px-5 py-8 text-center">
            <TypeIcon icon={itemType.icon} className="mx-auto size-6 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No {pluralLower} yet</p>
            <CardDescription className="mt-1">Create your first {singularLower} to get started.</CardDescription>
            {isCreatableItemType(itemType.name) && (
              <ItemCreateButton defaultType={itemType.name} className="mt-4">
                <Plus aria-hidden="true" />
                New {singularLower}
              </ItemCreateButton>
            )}
          </CardContent>
        </Card>
      ) : isFileType ? (
        <div className="mt-4 flex flex-col gap-2">
          {items.map((item) => (
            <ItemCardDrawerTrigger key={item.id} item={item}>
              <FileRow item={item} />
            </ItemCardDrawerTrigger>
          ))}
        </div>
      ) : (
        <div
          className={
            isImageType
              ? "mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              : "mt-4 grid gap-4 md:grid-cols-2"
          }
        >
          {items.map((item) => (
            <ItemCardDrawerTrigger key={item.id} item={item}>
              {isImageType ? <ImageThumbnailCard item={item} /> : <ItemCard item={item} />}
            </ItemCardDrawerTrigger>
          ))}
        </div>
      )}
    </section>
  );
}

import { Archive, Folder } from "lucide-react";

import { Card, CardContent, CardDescription } from "@/components/ui/card";
import {
  formatTypeLabel,
  getItemTypeIcon,
} from "@/components/dashboard/dashboard-helpers";
import { getCollectionStats } from "@/lib/db/collections";
import { getSidebarItemTypes } from "@/lib/db/item-types";
import { getItemStats } from "@/lib/db/items";
import { sanitizeColor } from "@/lib/constants";

/**
 * Profile usage stats: total items, total collections, and a per-type
 * breakdown. Async server component — fetch directly, like DashboardStats.
 */
export async function ProfileStats({ userId }: { userId: string }) {
  const [{ total: totalItems }, { total: totalCollections }, itemTypes] =
    await Promise.all([
      getItemStats(userId),
      getCollectionStats(userId),
      getSidebarItemTypes(userId),
    ]);

  const totals = [
    { label: "Total items", value: totalItems, Icon: Archive },
    { label: "Collections", value: totalCollections, Icon: Folder },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {totals.map(({ label, value, Icon }) => (
          <Card key={label} className="gap-0 rounded-2xl py-5">
            <CardContent className="px-5">
              <div className="flex items-center justify-between">
                <CardDescription>{label}</CardDescription>
                <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
              </div>
              <p className="mt-3 text-3xl font-bold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="gap-0 rounded-2xl py-5">
        <CardContent className="space-y-1 px-5">
          <CardDescription>Items by type</CardDescription>
          <ul className="divide-y divide-border">
            {itemTypes.map((type) => {
              const Icon = getItemTypeIcon(type.icon);
              const color = sanitizeColor(type.color);
              return (
                <li
                  key={type.id}
                  className="flex items-center gap-3 py-2.5 text-sm"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-8 items-center justify-center rounded-lg border"
                    style={color ? { borderColor: color } : undefined}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <span className="flex-1 font-medium">
                    {formatTypeLabel(type.name, { plural: true })}
                  </span>
                  <span className="text-muted-foreground">{type.itemCount}</span>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

import { Archive, Folder, Pin } from "lucide-react";

import { Card, CardContent, CardDescription } from "@/components/ui/card";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";

export async function DashboardStats({ userId }: { userId: string }) {
  const [
    { total: totalItems, pinned, addedThisMonth },
    { total: totalCollections, favorites },
  ] = await Promise.all([getItemStats(userId), getCollectionStats(userId)]);

  const stats = [
    {
      label: "Total items",
      value: totalItems,
      sub: `+${addedThisMonth} this month`,
      Icon: Archive,
    },
    {
      label: "Collections",
      value: totalCollections,
      sub: `${favorites} favorites`,
      Icon: Folder,
    },
    {
      label: "Pinned items",
      value: pinned,
      sub: "Keep close",
      Icon: Pin,
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {stats.map(({ label, value, sub, Icon }) => (
        <Card key={label} className="gap-0 rounded-2xl py-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl">
          <CardContent className="px-5">
            <div className="flex items-center justify-between">
              <CardDescription>{label}</CardDescription>
              <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
            </div>
            <p className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold">{value}</span>
              <span className="text-sm text-emerald-300">{sub}</span>
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

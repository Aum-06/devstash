import { Archive, Folder, Pin } from "lucide-react";

import { Card, CardContent, CardDescription } from "@/components/ui/card";
import { mockItems, mockItemTypeCounts } from "@/lib/mock-data";
import { getCollectionStats } from "@/lib/db/collections";

export async function DashboardStats() {
  const totalItems = Object.values(mockItemTypeCounts).reduce(
    (sum, count) => sum + count,
    0,
  );
  const { total: totalCollections, favorites } = await getCollectionStats();
  const pinned = mockItems.filter((item) => item.isPinned).length;

  const stats = [
    {
      label: "Total items",
      value: totalItems,
      sub: "+6 this month",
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
        <Card
          key={label}
          className="gap-0 rounded-2xl py-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
        >
          <CardContent className="px-5">
            <div className="flex items-center justify-between">
              <CardDescription>{label}</CardDescription>
              <Icon className="size-4 text-muted-foreground" />
            </div>
            <p className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold">{value}</span>
              <span className="text-sm text-emerald-400">{sub}</span>
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

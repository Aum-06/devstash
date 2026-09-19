import { Suspense } from "react";

import { CollectionsSection } from "@/components/dashboard/CollectionsSection";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { PinnedSection } from "@/components/dashboard/PinnedSection";
import { RecentItemsSection } from "@/components/dashboard/RecentItemsSection";
import { getDemoUserFirstName } from "@/lib/db/user";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Overview — DevStash",
  description: "Overview of your developer knowledge stash.",
};

function SectionSkeleton() {
  return (
    <Card className="rounded-2xl">
      <CardContent className="px-5 py-6">
        <div className="h-4 w-32 animate-pulse rounded bg-muted" />
        <div className="mt-3 h-3 w-48 animate-pulse rounded bg-muted" />
      </CardContent>
    </Card>
  );
}

export default async function DashboardPage() {
  const userName = await getDemoUserFirstName();
  return (
    <div className="space-y-8">
      <DashboardHeader userName={userName} />
      <Suspense fallback={<SectionSkeleton />}>
        <DashboardStats />
      </Suspense>
      <Suspense fallback={<SectionSkeleton />}>
        <PinnedSection />
      </Suspense>
      <Suspense fallback={<SectionSkeleton />}>
        <CollectionsSection />
      </Suspense>
      <Suspense fallback={<SectionSkeleton />}>
        <RecentItemsSection />
      </Suspense>
    </div>
  );
}

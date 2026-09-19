import { Suspense } from "react";

import { CollectionsSection } from "@/components/dashboard/CollectionsSection";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { PinnedSection } from "@/components/dashboard/PinnedSection";
import { RecentItemsSection } from "@/components/dashboard/RecentItemsSection";
import { SectionSkeleton } from "@/components/dashboard/SectionSkeleton";
import { getDemoUserFirstName } from "@/lib/db/user";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Overview — DevStash",
  description: "Overview of your developer knowledge stash.",
};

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

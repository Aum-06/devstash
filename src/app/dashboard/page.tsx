import { Suspense } from "react";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { CollectionsSection } from "@/components/dashboard/CollectionsSection";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { PinnedSection } from "@/components/dashboard/PinnedSection";
import { RecentItemsSection } from "@/components/dashboard/RecentItemsSection";
import { SectionSkeleton } from "@/components/dashboard/SectionSkeleton";
import { getDemoUserFirstName } from "@/lib/db/user";
import { firstNameFromIdentity } from "@/lib/names";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Overview — DevStash",
  description: "Overview of your developer knowledge stash.",
};

export default async function DashboardPage() {
  // Every dashboard query is scoped to this id, so each user only ever
  // sees their own items and collections.
  const session = await auth();
  const user = session?.user;
  if (!user?.id) {
    redirect("/sign-in");
  }
  const userId = user.id;
  const userName =
    firstNameFromIdentity(user.name, user.email) ?? (await getDemoUserFirstName());
  return (
    <div className="space-y-8">
      <DashboardHeader userName={userName} />
      <Suspense fallback={<SectionSkeleton />}>
        <DashboardStats userId={userId} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton />}>
        <PinnedSection userId={userId} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton />}>
        <CollectionsSection userId={userId} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton />}>
        <RecentItemsSection userId={userId} />
      </Suspense>
    </div>
  );
}

import { CollectionsSection } from "@/components/dashboard/CollectionsSection";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { PinnedSection } from "@/components/dashboard/PinnedSection";
import { RecentItemsSection } from "@/components/dashboard/RecentItemsSection";
import { getDemoUserFirstName } from "@/lib/db/user";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const userName = await getDemoUserFirstName();
  return (
    <div className="space-y-8">
      <DashboardHeader userName={userName} />
      <DashboardStats />
      <PinnedSection />
      <CollectionsSection />
      <RecentItemsSection />
    </div>
  );
}

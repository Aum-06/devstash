import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { auth } from "@/auth";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { UserAvatar } from "@/components/auth/UserAvatar";
import { SectionSkeleton } from "@/components/dashboard/SectionSkeleton";
import { ChangePasswordForm } from "@/components/profile/ChangePasswordForm";
import { DeleteAccountSection } from "@/components/profile/DeleteAccountSection";
import { ProfileStats } from "@/components/profile/ProfileStats";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getProfileUser } from "@/lib/db/user";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Profile — DevStash",
  description: "Your DevStash account, usage, and settings.",
};

export default async function ProfilePage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/sign-in?callbackUrl=/profile");
  }

  // DB is the source of truth; the session fills gaps when the read fails.
  const profile = await getProfileUser(userId);
  const displayName =
    profile?.name?.trim() || session.user.name?.trim() || "User";
  const displayEmail = profile?.email ?? session.user.email ?? "";
  const displayImage = profile?.image ?? session.user.image ?? null;
  const createdAt = profile?.createdAt ?? null;
  // Only email/password accounts (a password is set) can change it here.
  const canChangePassword = profile?.hasPassword ?? false;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-4 p-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to dashboard
      </Link>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Your DevStash account.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
          <UserAvatar
            name={displayName}
            email={displayEmail}
            image={displayImage}
            className="size-12"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{displayName}</p>
            <p className="truncate text-sm text-muted-foreground">
              {displayEmail}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {createdAt
                ? `Member since ${createdAt.toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}`
                : "Member since —"}
            </p>
          </div>
          <SignOutButton />
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Usage</CardTitle>
          <CardDescription>Your items and collections at a glance.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<SectionSkeleton />}>
            <ProfileStats userId={userId} />
          </Suspense>
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Security</CardTitle>
          <CardDescription>Manage your sign-in password.</CardDescription>
        </CardHeader>
        <CardContent>
          {canChangePassword ? (
            <ChangePasswordForm />
          ) : (
            <p className="text-sm text-muted-foreground">
              You signed in with GitHub, so there&apos;s no password to change
              here.{" "}
              <Link
                href="/forgot-password"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Set a password
              </Link>{" "}
              if you&apos;d like to sign in with email too.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-destructive/30">
        <CardHeader>
          <CardTitle className="text-destructive">Danger zone</CardTitle>
          <CardDescription>
            Irreversible account actions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Separator />
          <DeleteAccountSection email={displayEmail} />
        </CardContent>
      </Card>
    </main>
  );
}

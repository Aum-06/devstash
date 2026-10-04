import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { auth } from "@/auth";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { UserAvatar } from "@/components/auth/UserAvatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Profile — DevStash",
  description: "Your DevStash account.",
};

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/sign-in?callbackUrl=/profile");
  }

  const displayName = session.user.name?.trim() || "User";
  const displayEmail = session.user.email ?? "";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-4 p-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to dashboard
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Your DevStash account.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
          <UserAvatar
            name={session.user.name}
            email={session.user.email}
            image={session.user.image}
            className="size-12"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{displayName}</p>
            <p className="truncate text-sm text-muted-foreground">{displayEmail}</p>
          </div>
          <SignOutButton />
        </CardContent>
      </Card>
    </main>
  );
}

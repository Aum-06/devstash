import Link from "next/link";
import { XCircle } from "lucide-react";

import { AuthShell } from "@/components/auth/AuthShell";
import { ResendVerificationForm } from "@/components/auth/ResendVerificationForm";
import { VerifyEmailStatus } from "@/components/auth/VerifyEmailStatus";

export const metadata = {
  title: "Verify email — DevStash",
  description: "Verify your DevStash email address.",
};

interface VerifyEmailPageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const params = await searchParams;
  const token = params.token;

  return (
    <AuthShell>
      {!token ? (
        <div className="space-y-6">
          <div className="space-y-3 text-center">
            <XCircle aria-hidden="true" className="mx-auto size-10 text-destructive" />
            <h2 className="text-2xl font-bold tracking-tight">Invalid link</h2>
            <p className="text-sm text-muted-foreground">
              This verification link is missing its token. Request a new email below.{" "}
              <Link href="/sign-in" className="font-medium text-primary underline-offset-4 hover:underline">
                Back to sign in
              </Link>
            </p>
          </div>
          <ResendVerificationForm />
        </div>
      ) : (
        <VerifyEmailStatus token={token} />
      )}
    </AuthShell>
  );
}

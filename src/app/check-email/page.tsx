import { redirect } from "next/navigation";
import { MailCheck } from "lucide-react";

import { auth } from "@/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResendVerificationForm } from "@/components/auth/ResendVerificationForm";
import { isEmailVerificationEnabled } from "@/lib/verification";

export const metadata = {
  title: "Check your email — DevStash",
  description: "Verify your DevStash email address to finish signing up.",
};

interface CheckEmailPageProps {
  searchParams: Promise<{ email?: string; emailError?: string }>;
}

/**
 * Post-register landing: tells the user to click the link in their inbox.
 * Signed-in users have no business here — send them to the dashboard.
 */
export default async function CheckEmailPage({ searchParams }: CheckEmailPageProps) {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard");
  }
  // Verification disabled: this page is meaningless — the account is already
  // verified at register time, so send the user straight to sign-in.
  if (!isEmailVerificationEnabled()) {
    redirect("/sign-in?verified=1");
  }
  const params = await searchParams;
  const email = params.email?.trim() || "";
  const emailFailed = params.emailError === "1";

  return (
    <AuthShell>
      <div className="space-y-6">
        <div className="space-y-3 text-center">
          <MailCheck aria-hidden="true" className="mx-auto size-10 text-primary" />
          <h2 className="text-2xl font-bold tracking-tight">Check your email</h2>
          <p className="text-sm text-muted-foreground">
            {email ? (
              <>
                We sent a verification link to{" "}
                <span className="font-medium text-foreground">{email}</span>. Click
                the link to finish creating your account.
              </>
            ) : (
              "We sent you a verification link. Click the link in your email to finish creating your account."
            )}
          </p>
        </div>
        {emailFailed && (
          <p
            role="alert"
            className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-sm text-amber-300"
          >
            We couldn&apos;t send the verification email — try resending it below.
          </p>
        )}
        <ResendVerificationForm defaultEmail={email} />
      </div>
    </AuthShell>
  );
}

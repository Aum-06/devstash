import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignInForm } from "@/components/auth/SignInForm";

const DEFAULT_CALLBACK_URL = "/dashboard";

function safeCallbackUrl(value: string | undefined): string {
  if (value && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return DEFAULT_CALLBACK_URL;
}

interface SignInPageProps {
  searchParams: Promise<{ callbackUrl?: string; registered?: string; verified?: string; reset?: string }>;
}

export const metadata = {
  title: "Sign in — DevStash",
  description: "Sign in to DevStash with email/password or GitHub.",
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const session = await auth();
  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);
  if (session?.user) {
    redirect(callbackUrl);
  }

  return (
    <AuthShell>
      <SignInForm callbackUrl={callbackUrl} registered={params.registered === "1"} verified={params.verified === "1"} reset={params.reset === "1"} />
    </AuthShell>
  );
}

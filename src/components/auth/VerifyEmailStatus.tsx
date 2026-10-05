"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ResendVerificationForm } from "./ResendVerificationForm";

type Status =
  | { state: "verifying" }
  | { state: "success" }
  | { state: "error"; message: string; expired: boolean };

/**
 * Client status card for /verify-email: calls the verify API once for the
 * given token and renders verifying / success / invalid-expired states.
 *
 * StrictMode (dev) mounts, unmounts, and remounts, re-running this effect.
 * The AbortController in the cleanup cancels the first attempt before it is
 * dispatched, so only the second attempt reaches the server — exactly one
 * effective request per page open. (A ref guard must NOT be added here: it
 * would skip the second attempt while the cleanup aborts the first, leaving
 * zero requests and a spinner that never resolves.)
 */
export function VerifyEmailStatus({ token }: { token: string }) {
  const [status, setStatus] = useState<Status>({ state: "verifying" });

  useEffect(() => {
    const controller = new AbortController();
    async function verify() {
      try {
        const response = await fetch(
          `/api/auth/verify-email?token=${encodeURIComponent(token)}`,
          { signal: controller.signal },
        );
        const data = (await response.json()) as {
          success: boolean;
          error?: string;
          expired?: boolean;
        };
        if (response.ok && data.success) {
          setStatus({ state: "success" });
        } else {
          setStatus({
            state: "error",
            message: data.error || "This verification link is invalid.",
            expired: data.expired === true,
          });
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setStatus({ state: "error", message: "Something went wrong. Try again.", expired: false });
      }
    }
    verify();
    return () => {
      controller.abort();
    };
  }, [token]);

  if (status.state === "verifying") {
    return (
      <div className="space-y-4 text-center">
        <Loader2 aria-hidden="true" className="mx-auto size-10 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Verifying your email…</p>
      </div>
    );
  }

  if (status.state === "success") {
    return (
      <div className="space-y-6">
        <div className="space-y-3 text-center">
          <CheckCircle2 aria-hidden="true" className="mx-auto size-10 text-emerald-400" />
          <h2 className="text-2xl font-bold tracking-tight">Email verified</h2>
          <p className="text-sm text-muted-foreground">
            Your email is confirmed — sign in to get to your stash.
          </p>
        </div>
        <Button asChild className="h-10 w-full">
          <Link href="/sign-in?verified=1">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3 text-center">
        <XCircle aria-hidden="true" className="mx-auto size-10 text-destructive" />
        <h2 className="text-2xl font-bold tracking-tight">
          {status.expired ? "Link expired" : "Invalid link"}
        </h2>
        <p role="alert" className="text-sm text-muted-foreground">
          {status.message}{" "}
          {!status.expired && (
            <>
              If you already opened this link, your email may be verified —{" "}
              <Link href="/sign-in" className="font-medium text-primary underline-offset-4 hover:underline">
                try signing in
              </Link>
              .
            </>
          )}
        </p>
      </div>
      <ResendVerificationForm />
    </div>
  );
}

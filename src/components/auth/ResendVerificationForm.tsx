"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ResendVerificationFormProps {
  defaultEmail?: string;
}

/**
 * Client form that re-sends the verification link. Always shows the same
 * generic success copy (the API never leaks account existence).
 */
export function ResendVerificationForm({ defaultEmail = "" }: ResendVerificationFormProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [status, setStatus] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  // Countdown for 429 cooldowns — disables the button until resend is allowed.
  useEffect(() => {
    if (cooldownUntil == null) return;
    const tick = () => {
      const left = Math.ceil((cooldownUntil - Date.now()) / 1000);
      if (left <= 0) {
        setCooldownUntil(null);
        setCooldownLeft(0);
      } else {
        setCooldownLeft(left);
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [cooldownUntil]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setStatus({ kind: "error", message: "Enter your email address" });
      return;
    }
    setStatus(null);
    setPending(true);
    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = (await response.json()) as {
        success: boolean;
        message?: string;
        error?: string;
        retryAfterSeconds?: number;
      };
      if (response.status === 429) {
        setCooldownUntil(
          Date.now() + (data.retryAfterSeconds ?? 60) * 1000,
        );
        setStatus({ kind: "error", message: data.error || "Please wait before requesting another email" });
        return;
      }
      if (!response.ok || !data.success) {
        setStatus({ kind: "error", message: data.error || "Something went wrong. Try again." });
        return;
      }
      setStatus({
        kind: "success",
        message: data.message || "Verification email sent — check your inbox.",
      });
    } catch {
      setStatus({ kind: "error", message: "Something went wrong. Try again." });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <form onSubmit={handleSubmit} noValidate className="flex gap-2">
        <label htmlFor="resend-email" className="sr-only">
          Email address
        </label>
        <Input
          id="resend-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-10"
        />
        <Button type="submit" disabled={pending || cooldownUntil != null} className="h-10 shrink-0">
          {pending ? "Sending…" : cooldownUntil != null ? `Resend in ${cooldownLeft}s` : "Resend"}
        </Button>
      </form>
      {status && (
        <p
          role={status.kind === "error" ? "alert" : "status"}
          className={
            status.kind === "error"
              ? "rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
              : "rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-300"
          }
        >
          {status.message}
        </p>
      )}
      <p className="text-center text-sm text-muted-foreground">
        <Link href="/sign-in" className="font-medium text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}

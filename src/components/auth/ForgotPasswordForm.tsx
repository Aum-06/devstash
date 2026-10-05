"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ForgotPasswordFormProps {
  defaultEmail?: string;
}

/**
 * Client form that requests a password reset link. Always shows the same
 * generic success copy (the API never leaks account existence).
 */
export function ForgotPasswordForm({ defaultEmail = "" }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [status, setStatus] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  // Countdown for 429 cooldowns — disables the button until another request is allowed.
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
      const response = await fetch("/api/auth/forgot-password", {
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
        message: data.message || "If an account exists for this email, a reset link is on its way.",
      });
    } catch {
      setStatus({ kind: "error", message: "Something went wrong. Try again." });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-2xl font-bold tracking-tight">Forgot password</h2>
        <p className="text-sm text-muted-foreground">
          Enter your email and we&apos;ll send you a link to reset your password.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="forgot-password-email" className="text-sm font-medium">
            Email
          </label>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="forgot-password-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 pl-9"
            />
          </div>
        </div>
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
        <Button type="submit" disabled={pending || cooldownUntil != null} className="h-10 w-full">
          {pending ? "Sending…" : cooldownUntil != null ? `Resend in ${cooldownLeft}s` : "Send reset link"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/sign-in" className="font-medium text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Eye, EyeOff, Loader2, Lock, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

type Status =
  | { state: "idle" }
  | { state: "success" }
  | { state: "error"; message: string; expired: boolean };

/**
 * Client form for /reset-password: sets a new password for the given
 * single-use reset token. Renders idle / success / invalid-expired states.
 */
export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [pending, setPending] = useState(false);

  const passwordLongEnough = password.length >= MIN_PASSWORD_LENGTH;
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
      setStatus({
        state: "error",
        message: `Password must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_LENGTH} characters`,
        expired: false,
      });
      return;
    }
    if (password !== confirmPassword) {
      setStatus({ state: "error", message: "Passwords do not match", expired: false });
      return;
    }
    setStatus({ state: "idle" });
    setPending(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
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
          message: data.error || "This reset link is invalid.",
          expired: data.expired === true,
        });
      }
    } catch {
      setStatus({ state: "error", message: "Something went wrong. Try again.", expired: false });
    } finally {
      setPending(false);
    }
  }

  if (status.state === "success") {
    return (
      <div className="space-y-6">
        <div className="space-y-3 text-center">
          <CheckCircle2 aria-hidden="true" className="mx-auto size-10 text-emerald-400" />
          <h2 className="text-2xl font-bold tracking-tight">Password reset</h2>
          <p className="text-sm text-muted-foreground">
            Your password is updated — sign in with your new password.
          </p>
        </div>
        <Button asChild className="h-10 w-full">
          <Link href="/sign-in?reset=1">Sign in</Link>
        </Button>
      </div>
    );
  }

  const error = status.state === "error" ? status : null;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-2xl font-bold tracking-tight">Set a new password</h2>
        <p className="text-sm text-muted-foreground">
          Choose a new password for your account. This link can only be used once.
        </p>
      </div>

      {error && !error.expired && error.message && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
          {error.message}
        </p>
      )}
      {error?.expired && (
        <div className="space-y-3 text-center">
          <XCircle aria-hidden="true" className="mx-auto size-10 text-destructive" />
          <h2 className="text-2xl font-bold tracking-tight">Link expired</h2>
          <p role="alert" className="text-sm text-muted-foreground">
            {error.message}{" "}
            <Link href="/forgot-password" className="font-medium text-primary underline-offset-4 hover:underline">
              Request a new one
            </Link>
            .
          </p>
        </div>
      )}

      {!error?.expired && (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="reset-password-new" className="text-sm font-medium">
              New password
            </label>
            <div className="relative">
              <Lock
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="reset-password-new"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder={`${MIN_PASSWORD_LENGTH}+ characters`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby="reset-password-hints"
                className="h-10 pr-10 pl-9"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <Eye aria-hidden="true" className="size-4" />
                )}
              </button>
            </div>
            <ul id="reset-password-hints" className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
              <li
                className={cn(
                  "flex items-center gap-1.5",
                  passwordLongEnough ? "text-emerald-300" : "text-muted-foreground",
                )}
              >
                <Check aria-hidden="true" className="size-3.5" />
                {MIN_PASSWORD_LENGTH}+ characters
              </li>
              <li
                className={cn(
                  "flex items-center gap-1.5",
                  passwordsMatch ? "text-emerald-300" : "text-muted-foreground",
                )}
              >
                <Check aria-hidden="true" className="size-3.5" />
                Passwords match
              </li>
            </ul>
          </div>
          <div className="space-y-2">
            <label htmlFor="reset-password-confirm" className="text-sm font-medium">
              Confirm password
            </label>
            <div className="relative">
              <Lock
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="reset-password-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Repeat your new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-10 pl-9"
              />
            </div>
          </div>
          <Button type="submit" disabled={pending} className="h-10 w-full">
            {pending ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <Check aria-hidden="true" />
            )}
            {pending ? "Resetting…" : "Reset password"}
          </Button>
        </form>
      )}

      <p className="text-center text-sm text-muted-foreground">
        <Link href="/sign-in" className="font-medium text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}

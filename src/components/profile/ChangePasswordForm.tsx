"use client";

import { useState, type FormEvent } from "react";
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

type Status =
  | { state: "idle" }
  | { state: "success" }
  | { state: "error"; message: string };

/**
 * Signed-in password change: verifies the current password, then sets the
 * new one via POST /api/profile/change-password. Rendered only for accounts
 * with a password (email sign-ups) — see the profile page gate.
 */
export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [pending, setPending] = useState(false);

  const newLongEnough = newPassword.length >= MIN_PASSWORD_LENGTH;
  const passwordsMatch =
    newPassword.length > 0 && newPassword === confirmPassword;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!currentPassword) {
      setStatus({ state: "error", message: "Current password is required" });
      return;
    }
    if (
      newPassword.length < MIN_PASSWORD_LENGTH ||
      newPassword.length > MAX_PASSWORD_LENGTH
    ) {
      setStatus({
        state: "error",
        message: `New password must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_LENGTH} characters`,
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatus({ state: "error", message: "Passwords do not match" });
      return;
    }
    setStatus({ state: "idle" });
    setPending(true);
    try {
      const response = await fetch("/api/profile/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = (await response.json()) as {
        success: boolean;
        error?: string;
      };
      if (response.ok && data.success) {
        setStatus({ state: "success" });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setStatus({
          state: "error",
          message: data.error || "Could not change your password.",
        });
      }
    } catch {
      setStatus({
        state: "error",
        message: "Something went wrong. Try again.",
      });
    } finally {
      setPending(false);
    }
  }

  if (status.state === "success") {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-2.5 text-sm">
        <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-300" />
        <div className="space-y-2">
          <p className="text-emerald-300">Password changed.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setStatus({ state: "idle" })}
          >
            Change again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {status.state === "error" && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {status.message}
        </p>
      )}
      <div className="space-y-2">
        <label htmlFor="change-password-current" className="text-sm font-medium">
          Current password
        </label>
        <div className="relative">
          <Lock
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="change-password-current"
            type={showPasswords ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Your current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="h-10 pr-10 pl-9"
          />
          <button
            type="button"
            onClick={() => setShowPasswords((value) => !value)}
            aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
            aria-pressed={showPasswords}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            {showPasswords ? (
              <EyeOff aria-hidden="true" className="size-4" />
            ) : (
              <Eye aria-hidden="true" className="size-4" />
            )}
          </button>
        </div>
      </div>
      <div className="space-y-2">
        <label htmlFor="change-password-new" className="text-sm font-medium">
          New password
        </label>
        <div className="relative">
          <Lock
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="change-password-new"
            type={showPasswords ? "text" : "password"}
            autoComplete="new-password"
            placeholder={`${MIN_PASSWORD_LENGTH}+ characters`}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            aria-describedby="change-password-hints"
            className="h-10 pr-10 pl-9"
          />
        </div>
        <ul
          id="change-password-hints"
          className="flex flex-wrap gap-x-4 gap-y-1 text-xs"
        >
          <li
            className={cn(
              "flex items-center gap-1.5",
              newLongEnough ? "text-emerald-300" : "text-muted-foreground",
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
        <label htmlFor="change-password-confirm" className="text-sm font-medium">
          Confirm new password
        </label>
        <div className="relative">
          <Lock
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="change-password-confirm"
            type={showPasswords ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Repeat your new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="h-10 pl-9"
          />
        </div>
      </div>
      <Button type="submit" disabled={pending} className="h-10 w-full sm:w-auto">
        {pending && <Loader2 aria-hidden="true" className="animate-spin" />}
        {pending ? "Changing…" : "Change password"}
      </Button>
    </form>
  );
}

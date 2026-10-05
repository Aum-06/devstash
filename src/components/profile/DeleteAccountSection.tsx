"use client";

import { useState, type FormEvent } from "react";
import { signOut } from "next-auth/react";
import { AlertTriangle, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Danger-zone delete with a confirmation dialog: the user must type their
 * account email before the DELETE fires. On success the session is signed
 * out (the user row — and its items, collections, and sessions — is gone).
 */
export function DeleteAccountSection({ email }: { email: string }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const matches = confirmation.trim().toLowerCase() === email.toLowerCase();

  function closeDialog() {
    if (pending) return;
    setDialogOpen(false);
    setConfirmation("");
    setError(null);
  }

  async function handleDelete(event: FormEvent) {
    event.preventDefault();
    if (!matches) {
      setError("Type your account email to confirm");
      return;
    }
    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/profile/delete-account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: confirmation }),
      });
      const data = (await response.json()) as {
        success: boolean;
        error?: string;
      };
      if (response.ok && data.success) {
        await signOut({ callbackUrl: "/sign-in" });
      } else {
        setError(data.error || "Could not delete your account.");
      }
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Permanently delete your account and all of its items and collections.
        This cannot be undone.
      </p>
      <Button
        type="button"
        variant="destructive"
        onClick={() => setDialogOpen(true)}
      >
        <AlertTriangle aria-hidden="true" />
        Delete account
      </Button>

      {dialogOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={closeDialog}
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-2xl border bg-background p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3
                id="delete-account-title"
                className="text-lg font-semibold"
              >
                Delete your account?
              </h3>
              <p className="text-sm text-muted-foreground">
                This permanently removes <span className="font-medium text-foreground">{email}</span> and
                everything in it. Type your email below to confirm.
              </p>
            </div>
            <form onSubmit={handleDelete} noValidate className="space-y-4">
              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                >
                  {error}
                </p>
              )}
              <div className="space-y-2">
                <label
                  htmlFor="delete-account-confirm"
                  className="text-sm font-medium"
                >
                  Account email
                </label>
                <Input
                  id="delete-account-confirm"
                  type="email"
                  autoComplete="email"
                  placeholder={email}
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={closeDialog}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={pending || !matches}
                >
                  {pending && (
                    <Loader2 aria-hidden="true" className="animate-spin" />
                  )}
                  {pending ? "Deleting…" : "Delete everything"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

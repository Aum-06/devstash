"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { ChevronsUpDown, LogOut, UserRound } from "lucide-react";

import { UserAvatar } from "@/components/auth/UserAvatar";
import { DEMO_USER_EMAIL } from "@/lib/constants";
import type { TopBarUser } from "@/types/user";
import { cn } from "@/lib/utils";

interface SidebarUserProps {
  user?: TopBarUser | null;
  collapsed?: boolean;
  onNavigate?: () => void;
}

/**
 * Sidebar footer: avatar (links to `/profile`) + name/email + account
 * menu with Profile and Sign out. Collapsed mode renders avatar only.
 */
export function SidebarUser({ user, collapsed = false, onNavigate }: SidebarUserProps) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function handlePointerDown(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open ]);

  const displayName = user?.name?.trim() || "Demo User";
  const displayEmail = user?.email || DEMO_USER_EMAIL;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut({ callbackUrl: "/sign-in" });
    } finally {
      setSigningOut(false);
    }
  }

  if (collapsed) {
    return (
      <div className="border-t p-2">
        <Link
          href="/profile"
          onClick={onNavigate}
          title={`${displayName} — Profile`}
          aria-label={`${displayName} — Profile`}
          className="flex justify-center rounded-md p-1 transition-colors hover:bg-accent/50"
        >
          <UserAvatar name={user?.name} email={user?.email} image={user?.image} className="size-8" />
        </Link>
      </div>
    );
  }

  return (
    <div ref={menuRef} className="relative border-t p-2">
      {open && (
        <div
          role="menu"
          aria-label="Account"
          className="absolute inset-x-2 bottom-full mb-2 rounded-md border bg-popover p-1 shadow-md"
        >
          <Link
            href="/profile"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onNavigate?.();
            }}
            className="flex items-center gap-2 rounded-sm px-2 py-2 text-sm text-popover-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <UserRound aria-hidden="true" className="size-4 shrink-0" />
            Profile
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            disabled={signingOut}
            className={cn(
              "flex w-full items-center gap-2 rounded-sm px-2 py-2 text-sm text-popover-foreground transition-colors",
              "hover:bg-accent hover:text-accent-foreground disabled:opacity-50",
            )}
          >
            <LogOut aria-hidden="true" className="size-4 shrink-0" />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
      <div className="flex items-center gap-2 rounded-md px-1 py-1">
        <Link
          href="/profile"
          onClick={onNavigate}
          aria-label={`${displayName} — Profile`}
          title={`${displayName} (${displayEmail})`}
          className="shrink-0 rounded-full"
        >
          <UserAvatar name={user?.name} email={user?.email} image={user?.image} className="size-8" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{displayName}</p>
          <p className="truncate text-xs text-muted-foreground">{displayEmail}</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label="Account menu"
          title="Account menu"
          className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent/50 hover:text-accent-foreground"
        >
          <ChevronsUpDown aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}

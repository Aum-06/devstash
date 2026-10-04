"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/components/dashboard/TopBar";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  className?: string;
}

/**
 * Reusable avatar: GitHub `image` when present, initials fallback otherwise
 * (e.g. "Brad Traversy" → "BT", email local-part aware via `initials()`).
 */
export function UserAvatar({ name, email, image, className }: UserAvatarProps) {
  const displayName = name?.trim() || email?.trim() || "User";
  const fallback = initials(displayName) || "U";

  return (
    <Avatar className={cn("size-9", className)}>
      {image ? <AvatarImage src={image} alt={displayName} /> : null}
      <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">
        {fallback}
      </AvatarFallback>
    </Avatar>
  );
}

"use client";

import { useEffect, useState } from "react";

import { GREETING_HOURS } from "@/lib/constants";

function greetingForHour(hour: number): string {
  if (hour < GREETING_HOURS.morningEnd) return "Good morning";
  if (hour < GREETING_HOURS.afternoonEnd) return "Good afternoon";
  return "Good evening";
}

interface DashboardHeaderProps {
  userName?: string | null;
}

export function DashboardHeader({ userName }: DashboardHeaderProps) {
  // Client-only greeting to avoid server UTC vs client local mismatch.
  const [greeting, setGreeting] = useState("Good morning");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional client-only hydration fix
    setGreeting(greetingForHour(new Date().getHours()));
  }, []);

  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">WORKSPACE / OVERVIEW</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">
        {greeting}
        {userName ? `, ${userName}` : ""}.
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">Your developer knowledge, right where you left it.</p>
    </div>
  );
}

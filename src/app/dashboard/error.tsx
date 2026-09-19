"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="py-8">
      <Card className="rounded-2xl border-destructive/50">
        <CardContent className="px-5 py-8">
          <CardTitle className="text-destructive">Failed to load dashboard</CardTitle>
          <CardDescription className="mt-2">{error.message || "An unexpected error occurred."}</CardDescription>
          <div className="mt-4">
            <Button type="button" onClick={reset}>
              Try again
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

import { Card, CardContent } from "@/components/ui/card";

export function SectionSkeleton() {
  return (
    <Card className="rounded-2xl">
      <CardContent className="px-5 py-6">
        <div className="h-4 w-32 animate-pulse rounded bg-muted" />
        <div className="mt-3 h-3 w-48 animate-pulse rounded bg-muted" />
      </CardContent>
    </Card>
  );
}

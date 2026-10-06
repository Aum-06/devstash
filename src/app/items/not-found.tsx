import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";

export default function ItemsNotFound() {
  return (
    <div className="py-8">
      <Card className="rounded-2xl">
        <CardContent className="px-5 py-8 text-center">
          <CardTitle>Unknown item type</CardTitle>
          <CardDescription className="mt-2">This library section does not exist.</CardDescription>
          <Button asChild className="mt-4">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

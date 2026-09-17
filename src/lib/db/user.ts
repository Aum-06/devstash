import { prisma } from "@/lib/prisma";

const DEMO_USER_EMAIL = "demo@devstash.io";

export async function getDemoUserFirstName(): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { email: DEMO_USER_EMAIL },
    select: { name: true, email: true },
  });
  if (!user) return null;
  const source = user.name?.trim() || user.email;
  const first = source.split(/\s+/)[0]?.split("@")[0];
  return first || null;
}

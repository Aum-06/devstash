import { prisma } from "@/lib/prisma";
import { DEMO_USER_EMAIL } from "@/lib/constants";
import { logger } from "@/lib/logger";

export async function getDemoUserFirstName(): Promise<string | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { email: DEMO_USER_EMAIL },
      select: { name: true, email: true },
    });
    if (!user) return null;
    const source = user.name?.trim() || user.email;
    const first = source.split(/\s+/)[0]?.split("@")[0];
    return first || null;
  } catch (error) {
    logger.error("[db] getDemoUserFirstName failed", error);
    return null;
  }
}

export async function getDemoUser(): Promise<{ name: string | null; email: string; isPro: boolean } | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { email: DEMO_USER_EMAIL },
      select: { name: true, email: true, isPro: true },
    });
    return user;
  } catch (error) {
    logger.error("[db] getDemoUser failed", error);
    return null;
  }
}

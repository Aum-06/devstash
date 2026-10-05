import { prisma } from "@/lib/prisma";
import { DEMO_USER_EMAIL } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { firstNameFromIdentity } from "@/lib/names";

export async function getDemoUserFirstName(): Promise<string | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { email: DEMO_USER_EMAIL },
      select: { name: true, email: true },
    });
    if (!user) return null;
    return firstNameFromIdentity(user.name, user.email);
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

export interface ProfileUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  createdAt: Date;
  /** True when the account has a password (email/password sign-up or a later reset). */
  hasPassword: boolean;
}

/**
 * Profile-page user lookup scoped to the session id. The password hash is
 * never returned — only whether one is set (drives the change-password UI).
 */
export async function getProfileUser(userId: string): Promise<ProfileUser | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        createdAt: true,
        password: true,
      },
    });
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      image: user.image,
      createdAt: user.createdAt,
      hasPassword: user.password != null,
    };
  } catch (error) {
    logger.error("[db] getProfileUser failed", error);
    return null;
  }
}

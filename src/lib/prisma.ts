import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function normalizeConnectionString(url: string): string {
  try {
    const parsed = new URL(url);
    const mode = parsed.searchParams.get("sslmode");
    if (mode === "require" || mode === "prefer" || mode === "verify-ca" || mode === null) {
      // pg-connection-string v3 / pg v9 WARNING: 'require'/'prefer'/'verify-ca' are
      // currently aliases for 'verify-full' but will become weaker libpq semantics.
      // Explicitly use 'verify-full' to keep current secure behavior (see libpq-ssl.html).
      parsed.searchParams.set("sslmode", "verify-full");
      return parsed.toString();
    }
    return url;
  } catch {
    return url;
  }
}

function createPrismaClient(): PrismaClient {
  const rawUrl = process.env.DATABASE_URL ?? "";
  const connectionString = rawUrl ? normalizeConnectionString(rawUrl) : rawUrl;
  const adapter = new PrismaPg({
    connectionString,
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

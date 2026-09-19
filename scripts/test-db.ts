import { prisma } from "../src/lib/prisma";
import { DEMO_USER_EMAIL } from "../src/lib/constants";

const EXPECTED_COLLECTIONS: Array<{
  name: string;
  items: number;
  isFavorite: boolean;
}> = [
  { name: "React Patterns", items: 3, isFavorite: true },
  { name: "AI Workflows", items: 3, isFavorite: false },
  { name: "DevOps", items: 4, isFavorite: false },
  { name: "Terminal Commands", items: 4, isFavorite: true },
  { name: "Design Resources", items: 4, isFavorite: false },
];

const EXPECTED_TYPE_COUNTS: Record<string, number> = {
  snippet: 4,
  prompt: 3,
  command: 5,
  link: 6,
};

const EXPECTED_FAVORITE_ITEMS = [
  "Reusable Custom Hooks (useDebounce + useLocalStorage)",
  "Senior Code Review",
  "Tailwind CSS Documentation",
];

async function checkDemoUser(): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { email: DEMO_USER_EMAIL },
    select: {
      id: true,
      name: true,
      isPro: true,
      emailVerified: true,
      password: true,
    },
  });

  if (user === null) {
    throw new Error(`Demo user ${DEMO_USER_EMAIL} not found — run npm run prisma:seed`);
  }
  console.log(
    `demo user: ${DEMO_USER_EMAIL} (${user.name ?? "no name"}, pro: ${user.isPro}, verified: ${user.emailVerified !== null}, password set: ${user.password !== null})`,
  );

  if (user.isPro !== false) {
    throw new Error("Demo user should not be Pro");
  }
  if (user.emailVerified === null) {
    throw new Error("Demo user should be verified");
  }
  if (user.password === null) {
    throw new Error("Demo user should have a password");
  }

  return user.id;
}

async function checkDemoSeed(userId: string): Promise<void> {
  const collections = await prisma.collection.findMany({
    where: { userId },
    select: {
      name: true,
      description: true,
      isFavorite: true,
      items: {
        select: {
          item: {
            select: {
              title: true,
              contentType: true,
              content: true,
              url: true,
              language: true,
              isFavorite: true,
              itemType: { select: { name: true } },
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  if (collections.length !== EXPECTED_COLLECTIONS.length) {
    throw new Error(
      `Expected ${EXPECTED_COLLECTIONS.length} demo collections, found ${collections.length}`,
    );
  }

  const typeCounts: Record<string, number> = {};
  const favoriteItems: string[] = [];
  let totalItems = 0;

  for (const collection of collections) {
    const expected = EXPECTED_COLLECTIONS.find((c) => c.name === collection.name);
    if (expected === undefined) {
      throw new Error(`Unexpected demo collection: ${collection.name}`);
    }
    if (collection.items.length !== expected.items) {
      throw new Error(
        `Expected ${expected.items} items in ${collection.name}, found ${collection.items.length}`,
      );
    }
    if (collection.isFavorite !== expected.isFavorite) {
      throw new Error(
        `Expected isFavorite=${expected.isFavorite} for ${collection.name}, found ${collection.isFavorite}`,
      );
    }

    console.log(
      `\n${collection.isFavorite ? "★ " : ""}${collection.name} (${collection.items.length} items) — ${collection.description ?? ""}`,
    );
    for (const { item } of collection.items) {
      typeCounts[item.itemType.name] = (typeCounts[item.itemType.name] ?? 0) + 1;
      totalItems += 1;
      if (item.isFavorite) {
        favoriteItems.push(item.title);
      }

      if (item.contentType === "URL" && item.url === null) {
        throw new Error(`Link item missing url: ${item.title}`);
      }
      if (item.contentType === "TEXT" && item.content === null) {
        throw new Error(`Text item missing content: ${item.title}`);
      }

      const detail = item.url ?? item.language ?? "-";
      console.log(`  - [${item.itemType.name}] ${item.title} (${item.contentType}, ${detail})`);
    }
  }

  for (const [type, count] of Object.entries(EXPECTED_TYPE_COUNTS)) {
    if ((typeCounts[type] ?? 0) !== count) {
      throw new Error(`Expected ${count} ${type} items, found ${typeCounts[type] ?? 0}`);
    }
  }
  const extra = Object.keys(typeCounts).filter(
    (type) => EXPECTED_TYPE_COUNTS[type] === undefined,
  );
  if (extra.length > 0) {
    throw new Error(`Unexpected item types in seed data: ${extra.join(", ")}`);
  }

  const missingFavorites = EXPECTED_FAVORITE_ITEMS.filter(
    (title) => !favoriteItems.includes(title),
  );
  const unexpectedFavorites = favoriteItems.filter(
    (title) => !EXPECTED_FAVORITE_ITEMS.includes(title),
  );
  if (missingFavorites.length > 0 || unexpectedFavorites.length > 0) {
    throw new Error(
      `Favorite items mismatch — missing: ${missingFavorites.join(", ") || "none"}, unexpected: ${unexpectedFavorites.join(", ") || "none"}`,
    );
  }

  console.log(`\nseed data: ${collections.length} collections, ${totalItems} items`);
}

async function main(): Promise<void> {
  // 1. Raw connectivity check
  const now = await prisma.$queryRaw<Array<{ now: Date }>>`SELECT NOW()`;
  console.log("connected:", now[0]?.now.toISOString() ?? "unknown");

  // 2. Table counts
  const [users, itemTypes, items, collections, tags] = await Promise.all([
    prisma.user.count(),
    prisma.itemType.count(),
    prisma.item.count(),
    prisma.collection.count(),
    prisma.tag.count(),
  ]);
  console.log({ users, itemTypes, items, collections, tags });

  // 3. System item types must exist
  const systemTypes = await prisma.itemType.findMany({
    where: { isSystem: true, userId: null },
    select: { name: true, icon: true, color: true },
    orderBy: { name: "asc" },
  });
  console.log("system types:", systemTypes.map((t) => t.name).join(", "));

  if (systemTypes.length !== 7) {
    throw new Error(`Expected 7 system types, found ${systemTypes.length}`);
  }

  // 4. Demo seed data
  const demoUserId = await checkDemoUser();
  await checkDemoSeed(demoUserId);

  console.log("\nDB check passed!");
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });

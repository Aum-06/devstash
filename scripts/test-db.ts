import { prisma } from "../src/lib/prisma";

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

  console.log("DB check passed!");
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });

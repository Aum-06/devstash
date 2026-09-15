import { prisma } from "../src/lib/prisma";

const systemItemTypes = [
  { name: "snippet", icon: "Code", color: "#3b82f6" },
  { name: "prompt", icon: "Sparkles", color: "#8b5cf6" },
  { name: "command", icon: "Terminal", color: "#f97316" },
  { name: "note", icon: "StickyNote", color: "#fde047" },
  { name: "file", icon: "File", color: "#6b7280" },
  { name: "image", icon: "Image", color: "#ec4899" },
  { name: "link", icon: "Link", color: "#10b981" },
] as const;

async function main(): Promise<void> {
  console.log("Seeding system item types...");

  for (const type of systemItemTypes) {
    // findFirst + create (not upsert): Postgres treats NULLs as distinct in
    // the @@unique([name, userId]) constraint, so an upsert on
    // { name, userId: null } would never match and would duplicate rows.
    const existing = await prisma.itemType.findFirst({
      where: { name: type.name, userId: null },
      select: { id: true },
    });

    if (existing === null) {
      await prisma.itemType.create({
        data: { ...type, isSystem: true, userId: null },
      });
      console.log(`  + ${type.name}`);
    } else {
      console.log(`  = ${type.name} (exists)`);
    }
  }

  console.log("Seeding complete!");
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });

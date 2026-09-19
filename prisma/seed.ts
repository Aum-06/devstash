import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { BCRYPT_ROUNDS, DEMO_USER_EMAIL } from "../src/lib/constants";
import {
  seedCollections,
  seedItems,
  systemItemTypes,
} from "./seed-data";

const DEMO_USER_NAME = "Demo User";
const DEMO_USER_PASSWORD = "12345678";

async function ensureSystemTypes(): Promise<Map<string, string>> {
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

  const all = await prisma.itemType.findMany({
    where: { userId: null, isSystem: true },
    select: { id: true, name: true },
  });
  return new Map(all.map((t) => [t.name, t.id]));
}

async function ensureDemoUser(): Promise<string> {
  console.log("Seeding demo user...");
  const password = await bcrypt.hash(DEMO_USER_PASSWORD, BCRYPT_ROUNDS);
  const existing = await prisma.user.findUnique({
    where: { email: DEMO_USER_EMAIL },
    select: { id: true, emailVerified: true },
  });

  if (existing === null) {
    const user = await prisma.user.create({
      data: {
        email: DEMO_USER_EMAIL,
        name: DEMO_USER_NAME,
        password,
        isPro: false,
        emailVerified: new Date(),
      },
      select: { id: true },
    });
    console.log(`  + ${DEMO_USER_EMAIL}`);
    return user.id;
  }

  await prisma.user.update({
    where: { email: DEMO_USER_EMAIL },
    data: {
      name: DEMO_USER_NAME,
      password,
      isPro: false,
      ...(existing.emailVerified === null
        ? { emailVerified: new Date() }
        : {}),
    },
  });
  console.log(`  = ${DEMO_USER_EMAIL} (exists)`);
  return existing.id;
}

async function ensureCollections(userId: string): Promise<Map<string, string>> {
  console.log("Seeding collections...");
  const ids = new Map<string, string>();

  for (const collection of seedCollections) {
    const existing = await prisma.collection.findFirst({
      where: { name: collection.name, userId },
      select: { id: true },
    });

    if (existing === null) {
      const created = await prisma.collection.create({
        data: {
          ...collection,
          isFavorite: collection.isFavorite ?? false,
          userId,
        },
        select: { id: true },
      });
      console.log(`  + ${collection.name}`);
      ids.set(collection.name, created.id);
    } else {
      await prisma.collection.update({
        where: { id: existing.id },
        data: {
          description: collection.description,
          isFavorite: collection.isFavorite ?? false,
        },
      });
      console.log(`  = ${collection.name} (exists)`);
      ids.set(collection.name, existing.id);
    }
  }

  return ids;
}

async function ensureItems(
  userId: string,
  typeIds: Map<string, string>,
  collectionIds: Map<string, string>,
): Promise<void> {
  console.log("Seeding items...");

  for (const item of seedItems) {
    const itemTypeId = typeIds.get(item.type);
    const collectionId = collectionIds.get(item.collection);

    if (itemTypeId === undefined) {
      throw new Error(`Missing item type: ${item.type}`);
    }
    if (collectionId === undefined) {
      throw new Error(`Missing collection: ${item.collection}`);
    }

    const data = {
      title: item.title,
      description: item.description,
      contentType: item.contentType,
      content: item.content,
      url: item.url,
      language: item.language,
      isPinned: item.isPinned ?? false,
      isFavorite: item.isFavorite ?? false,
      userId,
      itemTypeId,
    };

    const existing = await prisma.item.findFirst({
      where: { title: item.title, userId },
      select: { id: true },
    });

    let itemId: string;
    if (existing === null) {
      const created = await prisma.item.create({
        data,
        select: { id: true },
      });
      itemId = created.id;
      console.log(`  + ${item.title}`);
    } else {
      await prisma.item.update({ where: { id: existing.id }, data });
      itemId = existing.id;
      console.log(`  = ${item.title} (exists)`);
    }

    await prisma.itemCollection.upsert({
      where: { itemId_collectionId: { itemId, collectionId } },
      update: {},
      create: { itemId, collectionId },
    });
  }
}

async function main(): Promise<void> {
  const typeIds = await ensureSystemTypes();
  const userId = await ensureDemoUser();
  const collectionIds = await ensureCollections(userId);
  await ensureItems(userId, typeIds, collectionIds);

  const counts = await Promise.all([
    prisma.user.count({ where: { email: DEMO_USER_EMAIL } }),
    prisma.collection.count({ where: { userId } }),
    prisma.item.count({ where: { userId } }),
  ]);
  console.log(
    `Seeding complete! (users: ${counts[0]}, collections: ${counts[1]}, items: ${counts[2]})`,
  );
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });

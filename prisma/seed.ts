import bcrypt from "bcryptjs";
import { ContentType } from "../generated/prisma/client";
import { prisma } from "../src/lib/prisma";
import { BCRYPT_ROUNDS, DEMO_USER_EMAIL } from "../src/lib/constants";

const DEMO_USER_NAME = "Demo User";
const DEMO_USER_PASSWORD = "12345678";

const systemItemTypes = [
  { name: "snippet", icon: "Code", color: "#3b82f6" },
  { name: "prompt", icon: "Sparkles", color: "#8b5cf6" },
  { name: "command", icon: "Terminal", color: "#f97316" },
  { name: "note", icon: "StickyNote", color: "#fde047" },
  { name: "file", icon: "File", color: "#6b7280" },
  { name: "image", icon: "Image", color: "#ec4899" },
  { name: "link", icon: "Link", color: "#10b981" },
] as const;

type SeedItemTypeName = "snippet" | "prompt" | "command" | "link";

interface SeedCollection {
  name: string;
  description: string;
  isFavorite?: boolean;
}

interface SeedItem {
  collection: string;
  type: SeedItemTypeName;
  title: string;
  description: string;
  contentType: ContentType;
  content: string | null;
  url: string | null;
  language: string | null;
  isPinned?: boolean;
  isFavorite?: boolean;
}

const seedCollections: SeedCollection[] = [
  {
    name: "React Patterns",
    description: "Reusable React patterns and hooks",
    isFavorite: true,
  },
  { name: "AI Workflows", description: "AI prompts and workflow automations" },
  { name: "DevOps", description: "Infrastructure and deployment resources" },
  {
    name: "Terminal Commands",
    description: "Useful shell commands for everyday development",
    isFavorite: true,
  },
  { name: "Design Resources", description: "UI/UX resources and references" },
];

const seedItems: SeedItem[] = [
  {
    collection: "React Patterns",
    type: "snippet",
    title: "Reusable Custom Hooks (useDebounce + useLocalStorage)",
    description:
      "Debounce fast-changing values and persist state to localStorage with these copy-paste hooks.",
    contentType: ContentType.TEXT,
    language: "TypeScript",
    url: null,
    isPinned: true,
    isFavorite: true,
    content: `import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export function useLocalStorage<T>(key: string, initialValue: T): [T, (next: T) => void] {
  const [stored, setStored] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? initialValue : (JSON.parse(raw) as T);
    } catch {
      return initialValue;
    }
  });

  function setValue(next: T): void {
    setStored(next);
    window.localStorage.setItem(key, JSON.stringify(next));
  }

  return [stored, setValue];
}`,
  },
  {
    collection: "React Patterns",
    type: "snippet",
    title: "Compound Components via Context",
    description:
      "Build flexible component APIs (like Tabs) with React context and compound components.",
    contentType: ContentType.TEXT,
    language: "TypeScript",
    url: null,
    content: `import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

interface TabsContextValue {
  active: string;
  select: (id: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs(): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (ctx === null) throw new Error("Must be used inside Tabs");
  return ctx;
}

export function Tabs({ children, defaultTab }: { children: ReactNode; defaultTab: string }) {
  const [active, setActive] = useState(defaultTab);
  return (
    <TabsContext.Provider value={{ active, select: setActive }}>
      <div className="tabs">{children}</div>
    </TabsContext.Provider>
  );
}

export function Tab({ id, children }: { id: string; children: ReactNode }) {
  const { active, select } = useTabs();
  return (
    <button type="button" aria-selected={active === id} onClick={() => select(id)}>
      {children}
    </button>
  );
}`,
  },
  {
    collection: "React Patterns",
    type: "snippet",
    title: "Shared TypeScript Utilities",
    description:
      "Small helpers for formatting dates, grouping arrays, and joining class names.",
    contentType: ContentType.TEXT,
    language: "TypeScript",
    url: null,
    content: `export function formatDate(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function groupBy<T>(rows: T[], key: (row: T) => string): Record<string, T[]> {
  const groups: Record<string, T[]> = {};
  for (const row of rows) {
    const k = key(row);
    if (groups[k] === undefined) groups[k] = [];
    groups[k].push(row);
  }
  return groups;
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}`,
  },
  {
    collection: "AI Workflows",
    type: "prompt",
    title: "Senior Code Review",
    description:
      "Ask the AI to review a diff like a senior engineer: bugs, edge cases, and performance.",
    contentType: ContentType.TEXT,
    language: null,
    url: null,
    isPinned: true,
    isFavorite: true,
    content: `You are a senior staff engineer reviewing a pull request. Be direct and specific.

Context: [paste language, framework, and what the change is supposed to do]

Review the diff below for:
1. Correctness bugs and missed edge cases
2. Performance problems (N+1 queries, needless re-renders, large payloads)
3. Security issues (injection, auth checks, leaked secrets)
4. Readability and naming

Rules:
- Quote the exact lines you comment on.
- Rank every finding as blocker, suggestion, or nit.
- If something is fine, say so in one line and move on.
- End with a verdict: approve, approve with nits, or request changes.

Diff:
[paste diff]`,
  },
  {
    collection: "AI Workflows",
    type: "prompt",
    title: "Documentation Generator",
    description:
      "Turn source code into concise README-ready docs with usage examples.",
    contentType: ContentType.TEXT,
    language: null,
    url: null,
    content: `You are a technical writer. Generate documentation for the code below.

Output exactly these sections:
1. Overview — one paragraph, no jargon.
2. Usage — a minimal runnable example in a fenced code block.
3. API — one bullet per exported function, with signature and one-line purpose.
4. Edge cases — bullets for errors, limits, and surprising behavior.

Rules:
- Do not invent parameters or behavior that is not in the code.
- Keep the whole doc under 300 words.
- Use sentence case for headings.

Code:
[paste code]`,
  },
  {
    collection: "AI Workflows",
    type: "prompt",
    title: "Refactoring Assistant",
    description:
      "Get a safe, step-by-step plan to refactor legacy code without changing behavior.",
    contentType: ContentType.TEXT,
    language: null,
    url: null,
    content: `You are a refactoring coach. Help me clean up the code below without changing behavior.

First, list the top 3 code smells you see, each with the exact lines.
Then propose a refactor plan as numbered steps small enough to commit separately.
For each step, state what to change and how to verify it still works (tests to run or checks to do).

Constraints:
- No new features or dependency changes.
- Keep public APIs stable unless you flag the break explicitly.
- Ask one clarifying question first if the intent of the code is ambiguous.

Code:
[paste code]`,
  },
  {
    collection: "DevOps",
    type: "snippet",
    title: "Multi-stage Dockerfile for Node",
    description:
      "Production-ready multi-stage Dockerfile for Node apps: slim runtime, non-root user.",
    contentType: ContentType.TEXT,
    language: "Dockerfile",
    url: null,
    content: `FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S app && adduser -S app -G app
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
USER app
EXPOSE 3000
CMD ["npm", "start"]`,
  },
  {
    collection: "DevOps",
    type: "command",
    title: "Production Deploy Script",
    description:
      "Deploy flow: pull, migrate the database, rebuild, and restart the process manager.",
    contentType: ContentType.TEXT,
    language: "Bash",
    url: null,
    content: `#!/usr/bin/env bash
set -euo pipefail

git pull --ff-only
npx prisma migrate deploy
npm ci
npm run build
pm2 restart devstash --update-env
pm2 save
echo "deploy ok"`,
  },
  {
    collection: "DevOps",
    type: "link",
    title: "Docker Documentation",
    description:
      "Official Docker reference: Dockerfiles, Compose, and best practices.",
    contentType: ContentType.URL,
    content: null,
    language: null,
    url: "https://docs.docker.com/",
  },
  {
    collection: "DevOps",
    type: "link",
    title: "GitHub Actions Documentation",
    description:
      "Official guide to CI/CD workflows, caching, and deployments with GitHub Actions.",
    contentType: ContentType.URL,
    content: null,
    language: null,
    url: "https://docs.github.com/en/actions",
  },
  {
    collection: "Terminal Commands",
    type: "command",
    title: "Git Daily Operations",
    description:
      "Aliases and one-liners for status, stash, and safe history rewrites.",
    contentType: ContentType.TEXT,
    language: "Bash",
    url: null,
    content: `# compact status + branch
git status -sb

# stash including untracked, restore later
git stash push -u -m "wip"
git stash pop

# undo last commit, keep changes
git reset --soft HEAD~1

# prune deleted remote branches
git fetch --prune`,
  },
  {
    collection: "Terminal Commands",
    type: "command",
    title: "Docker Cleanup and Logs",
    description:
      "Reclaim disk space and tail container logs without the dashboard.",
    contentType: ContentType.TEXT,
    language: "Bash",
    url: null,
    content: `# follow logs for one service
docker compose logs -f --tail=200 app

# remove stopped containers and dangling images
docker system prune -f

# full cleanup including volumes (destructive)
docker system prune -a --volumes

# shell into a running container
docker compose exec app sh`,
  },
  {
    collection: "Terminal Commands",
    type: "command",
    title: "Find and Kill Process on Port",
    description:
      "Free a busy port and inspect what is listening before you kill it.",
    contentType: ContentType.TEXT,
    language: "Bash",
    url: null,
    content: `# show what listens on port 3000
lsof -i :3000

# kill everything on port 3000
lsof -ti :3000 | xargs kill -9

# Windows PowerShell equivalent
# Get-NetTCPConnection -LocalPort 3000 | Select-Object OwningProcess
# Stop-Process -Id <pid>`,
  },
  {
    collection: "Terminal Commands",
    type: "command",
    title: "Package Manager Shortcuts",
    description:
      "Install, update, and audit dependencies across npm projects.",
    contentType: ContentType.TEXT,
    language: "Bash",
    url: null,
    content: `# clean install from lockfile (CI-safe)
npm ci

# update one dependency to latest
npm install lodash@latest

# find outdated packages
npm outdated

# check for vulnerabilities
npm audit`,
  },
  {
    collection: "Design Resources",
    type: "link",
    title: "Tailwind CSS Documentation",
    description:
      "Official Tailwind reference: utility classes, theming, and v4 CSS-based config.",
    contentType: ContentType.URL,
    content: null,
    language: null,
    isPinned: true,
    isFavorite: true,
    url: "https://tailwindcss.com/docs",
  },
  {
    collection: "Design Resources",
    type: "link",
    title: "shadcn/ui Components",
    description:
      "Accessible React component collection built on Radix primitives and Tailwind.",
    contentType: ContentType.URL,
    content: null,
    language: null,
    url: "https://ui.shadcn.com",
  },
  {
    collection: "Design Resources",
    type: "link",
    title: "Material Design 3",
    description:
      "Google's design system: color, typography, and component guidelines.",
    contentType: ContentType.URL,
    content: null,
    language: null,
    url: "https://m3.material.io/",
  },
  {
    collection: "Design Resources",
    type: "link",
    title: "Lucide Icons",
    description:
      "Open-source icon set with React components used for DevStash item type icons.",
    contentType: ContentType.URL,
    content: null,
    language: null,
    url: "https://lucide.dev/icons",
  },
];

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

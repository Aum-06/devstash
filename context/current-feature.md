# Current Feature

<!-- No active feature — add the next one here -->

## Status

Completed

## Goals

<!-- Goals and requirements -->

## Notes

<!-- Any extra notes -->

## History

<!-- Keep this updated. Earliest to latest -->

- 2026-09-14 — Initial Next.js setup (Completed): scaffolded via Create Next App (Next.js 16.3.5, React 19.2.8, TypeScript, Tailwind CSS v4, ESLint), added DevStash context docs (`project-overview.md`, `coding-standards.md`, `ai-interaction.md`), cleaned default scaffold (`src/app/page.tsx` → minimal `DevStash` placeholder, trimmed `layout.tsx`/`globals.css`, removed default public SVGs). Commits `9457a1d` + `8064d60` on `main`, pushed to `origin/main`.
- 2026-09-14 — Dashboard UI Phase 1 (Completed, uncommitted on `feature/dashboard-phase-1`): shadcn/ui init (Tailwind v4 theme in `globals.css`, `components.json`, `lib/utils.ts`, `ui/button.tsx` + `ui/input.tsx`), `/dashboard` route with TopBar (search + New item, display-only) and sidebar/main placeholders, dark mode default, fixed `LayoutProps<"/">` → `ReactNode` in root layout, added `suppressHydrationWarning` to `<body>` for extension-injected attribute mismatch.
- 2026-09-14 — Dashboard UI Phase 2 (Closed without implementation, per user): doc was set to In Progress but no code was built — sidebar/drawer/responsive fix deferred until user requests Phase 2 implementation.
- 2026-09-14 — Dashboard UI Phase 2 (Completed, uncommitted on `feature/dashboard-phase-2`): collapsible sidebar (`AppSidebar` — Library types → `/items/TYPE`, collapsible Pinned section with pinned items, collapsible flat Collections list with shared chevron/plus icon-button spec), shadcn Sheet mobile drawer (`ui/sheet.tsx` + `@radix-ui/react-dialog`, `85vw` cap), TopBar with sidebar toggle/search + ⌘K/New item (icon-only on mobile)/settings/shadcn Avatar (`ui/avatar.tsx` + `@radix-ui/react-avatar`), dark theme retinted to screenshots (blue-black bg, lavender primary), hidden sidebar scrollbar, `devIndicators: false`. Per user: avatar lives in top bar (not sidebar bottom). Verified `lint + tsc + build` clean.
- 2026-09-14 — Dashboard UI Phase 3 (Completed on `feature/dashboard-phase-3`): main content area per screenshots (`dashboard-ui-main1/2/3.png`) — `DashboardHeader` (WORKSPACE/OVERVIEW, greeting, New item), `DashboardStats` (totals from mock data), `PinnedSection` (pinned cards, type-tinted borders), `CollectionsSection` (4 recent collections, 2×2 grid), `RecentItemsSection` (10 most recent items, 2-col grid, descriptions + footer), all data via direct import from `src/lib/mock-data.ts`, shadcn `Card`/`Badge`/`Separator`/`Button` throughout (added `ui/card.tsx` + `ui/badge.tsx` + `ui/separator.tsx` via shadcn CLI, fixed generated imports to `@/lib/utils` + scoped radix packages). Pin icons display-only (no toggle — no DB yet). Verified `lint + tsc + build` clean.
- 2026-09-15 — Prisma + Neon PostgreSQL Setup (Completed on `feature/database-setup`): Prisma 7.10.0 stable per user decision (spec said v8, rejected — v8 is RC with contract workflow + no NextAuth adapter support), full schema from overview (`User`, NextAuth `Account`/`Session`/`VerificationToken`, `Item`+`ContentType`, `ItemType`, `Collection`, `ItemCollection`, `Tag`) with indexes/cascades in `prisma/schema.prisma`, `prisma7.config.ts` (v7 canonical name) with tsx seed, initial migration `20260915185411_init` applied to Neon dev branch (`migrate status` clean), idempotent seed of 7 system types (`findFirst`+`create` — NULL-safe under Postgres unique semantics), `src/lib/prisma.ts` singleton + `PrismaPg` adapter, npm scripts (`prisma:generate/migrate/migrate:deploy/migrate:status/seed/studio/validate`, `db:test`), `scripts/test-db.ts` connectivity/counts check, `.env.example` template (`.env` + `generated/` gitignored, `!.env.example` exception). Init-scaffolded agent-skills folders removed as out of spec. Dashboard still on mock data. Verified `lint + tsc + build` clean.
- 2026-09-16 — Seed Demo Data (Completed on `feature/seed-demo-data`): overwrote `prisma/seed.ts` with idempotent demo seed per `seed-spec.md` — demo user `demo@devstash.io` (upsert by email, `bcryptjs` 12 rounds, `isPro: false`, `emailVerified: now`), 7 system types (NULL-safe `findFirst`+`create` preserved), 5 collections (`React Patterns` 3, `AI Workflows` 3, `DevOps` 4, `Terminal Commands` 4, `Design Resources` 4) + 18 items (4 snippets, 3 prompts, 5 commands, 6 links with real URLs) joined via `ItemCollection` upsert, `TEXT`/`URL` + `language` set per type. Added `bcryptjs` + `@types/bcryptjs`. Verified `lint + tsc + prisma validate + build` clean, double seed stable at 1 user / 5 collections / 18 items, `db:test` passed.
- 2026-09-16 — DB Check Shows Demo Data (Completed on `feature/db-check-demo-data`): extended `scripts/test-db.ts` (`npm run db:test`) with `checkDemoUser()` (prints name/pro/verified/password-set, fails if missing, Pro, unverified, or passwordless) and `checkDemoSeed()` (prints 5 collections with items ordered by name, asserts per-collection counts 3/3/4/4/4, per-type totals snippet 4 / prompt 3 / command 5 / link 6, every `URL` item has `url` and every `TEXT` item has `content`). Existing connectivity/counts/system-type checks untouched. Verified `lint + tsc` clean, `db:test` passes (`5 collections, 18 items`).

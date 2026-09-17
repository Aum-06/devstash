# Current Feature

## Dashboard Greeting Fix

## Status

Completed

## Goals

- Replace hardcoded `Good morning, Aum.` in `DashboardHeader` with time-aware greeting (morning/afternoon/evening by local time)
- Use demo user's first name from DB (`demo@devstash.io`), no hardcoded name
- Hydration-safe: compute time-of-day on client after mount

## Notes

- No auth yet, so demo user is the name source; wire to session user when NextAuth lands
- `TopBar` `mockUser` avatar still placeholder — out of scope

## History

- 2026-09-17 — Dashboard Greeting Fix (Completed on `fix/dashboard-greeting`, uncommitted): replaced hardcoded `Good morning, Aum.` with time-aware greeting (morning/afternoon/evening from viewer local time, `suppressHydrationWarning` for server/client hour skew) + demo user's first name from DB via new `src/lib/db/user.ts` (`getDemoUserFirstName()`), `dashboard/page.tsx` fetches name server-side and passes `userName` prop. Verified `lint + tsc + build` clean.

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
- 2026-09-17 — Dashboard Collections (Completed on `feature/dashboard-collections`): dashboard collections now DB-backed per `dashboard-collections-spec.md` — new `src/lib/db/collections.ts` (`getRecentCollections(6)` with item counts, distinct types ranked by frequency, dominant type color; `getCollectionStats()` total/favorites), `CollectionsSection` is an async server component fetching via Prisma (card border + dot use dominant type color, real type icons/labels, design unchanged), `DashboardStats` collections card uses real DB total/favorites (items/pinned still mock — out of scope), `dashboard/page.tsx` set to `force-dynamic`. Also added shared hover lift (`-translate-y-0.5` + `shadow-xl`, 200ms) to all dashboard cards (collections, pinned, recent, stats). Sidebar/pinned/recent sections still on mock data. Verified `lint + tsc + build` clean, `db:test` passes.
- 2026-09-17 — Dashboard Items (Completed on `feature/dashboard-items`): dashboard pinned + recent items now DB-backed per `dashboard-items-spec.md` — new `src/lib/db/items.ts` (`getPinnedItems(6)`, `getRecentItems(10)`, `getItemStats()` with `itemType` + first collection name), `PinnedSection`/`RecentItemsSection` are async server components fetching via Prisma (card icon/border from item type, type tags + descriptions + footers unchanged, `PinnedSection` returns `null` when empty), `DashboardStats` uses real item totals/pinned. Seed pins 3 demo items (snippet/prompt/link) via idempotent `isPinned` flag. Sidebar/`TopBar` still on mock data — out of scope. Verified `lint + tsc + build` clean, `db:test` passes.
- 2026-09-17 — Stats & Sidebar (Completed on `feature/stats-sidebar`): sidebar now DB-backed per `stats-sidebar-spec.md` — new `src/lib/db/item-types.ts` (`getSidebarItemTypes()` with per-type counts, canonical seed order), `getSidebarCollections()` in `collections.ts` (favorites + recents with item counts + dominant type color, shared rank helper), async `dashboard/layout.tsx` fetches sidebar data once and passes `SidebarData` through `DashboardShell` to prop-driven `AppSidebar` (system types with icons/counts → `/items/TYPEs`, favorites with amber stars, recents with dominant-color dots, "View all collections" → `/collections`, empty groups skipped, collapsed/mobile-drawer behavior unchanged). Pinned section removed from sidebar per user (declutter — pinned items still in main-area `PinnedSection`). Item cards show favorite state: amber filled star on `PinnedSection`/`RecentItemsSection` when `isFavorite`, muted otherwise. Seed marks 2 favorite collections (`React Patterns`, `Terminal Commands`) + 3 favorite items idempotently; `db:test` asserts favorite flags/titles. Mock-data imports removed from sidebar + `dashboard-helpers.ts` (`TopBar` `mockUser` untouched — out of scope). `DashboardStats` was already DB-backed — reused as-is. Verified `lint + tsc + build` clean, `db:test` passes, live production smoke test 200 with 10 amber stars rendered and no `/items/pinned` sidebar link.

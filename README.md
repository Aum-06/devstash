# DevStash

> Your second brain for developer knowledge — snippets, prompts, commands, notes, links, files, and images in one fast, searchable hub.

[![Next.js](https://img.shields.io/badge/Next.js-16.3.5-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.2.8-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Prisma](https://img.shields.io/badge/Prisma-7.10.0-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![NextAuth](https://img.shields.io/badge/NextAuth-v5_beta-6C47FF)](https://authjs.dev)
[![Vitest](https://img.shields.io/badge/tests-Vitest-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev)
[![Status](https://img.shields.io/badge/status-active_development-yellow)](#roadmap-and-known-gaps)

DevStash is a full-stack developer knowledge hub built with the Next.js App Router, React Server Components, Prisma, and PostgreSQL. It gives developers one place to capture and retrieve the things they otherwise scatter across VS Code, chat histories, browser bookmarks, gists, and random folders.

The project is under active development. The core item, collection, authentication, profile, editor, and upload flows are implemented; search, collection detail pages, billing, AI features, and Pro gating are planned. See [Roadmap and Known Gaps](#roadmap-and-known-gaps) for the current status.

---

## Table of Contents

- [Overview](#overview)
  - [The Problem](#the-problem)
  - [Who It Is For](#who-it-is-for)
- [Screenshots](#screenshots)
- [Features](#features)
  - [Items and Item Types](#items-and-item-types)
  - [Item Lifecycle](#item-lifecycle)
  - [Editors and Content](#editors-and-content)
  - [File and Image Uploads](#file-and-image-uploads)
  - [Collections](#collections)
  - [Dashboard and Navigation](#dashboard-and-navigation)
  - [Authentication and Accounts](#authentication-and-accounts)
  - [UX and Accessibility](#ux-and-accessibility)
  - [Planned Features](#planned-features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
  - [Request Flow](#request-flow)
  - [Key Architectural Decisions](#key-architectural-decisions)
- [Data Model](#data-model)
  - [Entities](#entities)
  - [Content Types and Type Mapping](#content-types-and-type-mapping)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Clone and Install](#1-clone-and-install)
  - [2. Configure Environment Variables](#2-configure-environment-variables)
  - [3. Set Up the Database](#3-set-up-the-database)
  - [4. Run the App](#4-run-the-app)
  - [5. Demo Data](#5-demo-data)
  - [Optional Integrations](#optional-integrations)
- [Available Scripts](#available-scripts)
- [Testing and Quality](#testing-and-quality)
- [API Reference](#api-reference)
  - [Server Actions](#server-actions)
  - [Route Handlers](#route-handlers)
  - [Page Routes](#page-routes)
- [Deployment](#deployment)
- [Security Notes](#security-notes)
- [Development Conventions](#development-conventions)
- [Roadmap and Known Gaps](#roadmap-and-known-gaps)
- [License](#license)
- [Acknowledgements](#acknowledgements)

---

## Overview

### The Problem

Developer knowledge is fragmented:

| Resource | Where it usually ends up |
| --- | --- |
| Code snippets | VS Code, Notion, GitHub Gists |
| AI prompts | Chat histories |
| Context files | Buried inside old projects |
| Useful links | Browser bookmarks |
| Commands | `.txt` files, shell history |
| Templates | Gists, local folders |

The result is context switching, lost knowledge, and inconsistent workflows.

### The Solution

DevStash provides one place to store, organize, and retrieve developer resources. Items are the core unit. Every item has a type that controls its editor, content model, color, and presentation. Items can be tagged, favorited, pinned, and assigned to zero, one, or many collections.

### Who It Is For

| User type | Primary needs |
| --- | --- |
| Everyday developer | Fast access to snippets, prompts, commands, and links |
| AI-first developer | Save prompts, contexts, workflows, and system messages |
| Content creator / educator | Store code blocks, explanations, and course notes |
| Full-stack builder | Collect patterns, boilerplates, and API examples |

---

## Screenshots

The screenshots below are design references stored in `context/screenshots/`. The UI is implemented against them, but small details may drift as the app evolves.

| Dashboard overview | Item drawer |
| --- | --- |
| ![Dashboard overview](context/screenshots/dashboard-ui-main1.png) | ![Item drawer](context/screenshots/dashboard-ui-drawer.png) |

<details>
<summary>More dashboard screenshots</summary>

| View | Screenshot |
| --- | --- |
| Dashboard alternate view | ![Dashboard alternate view](context/screenshots/dashboard-ui-main2.png) |
| Dashboard alternate view 2 | ![Dashboard alternate view 2](context/screenshots/dashboard-ui-main3.png) |

</details>

---

## Features

### Items and Item Types

DevStash ships with seven immutable system types. Each type has its own icon, color, content model, editor, and route.

| Type | Icon | Color | Content | Editor / view | Route |
| --- | --- | --- | --- | --- | --- |
| Snippet | `Code` | `#3b82f6` (blue) | Text | Monaco Editor | `/items/snippets` |
| Prompt | `Sparkles` | `#8b5cf6` (purple) | Text | Markdown editor | `/items/prompts` |
| Command | `Terminal` | `#f97316` (orange) | Text | Monaco Editor | `/items/commands` |
| Note | `StickyNote` | `#fde047` (yellow) | Text | Markdown editor | `/items/notes` |
| File | `File` | `#6b7280` (gray) | File | Upload + file list | `/items/files` |
| Image | `Image` | `#ec4899` (pink) | File | Upload + image gallery | `/items/images` |
| Link | `Link` | `#10b981` (emerald) | URL | URL input + link card | `/items/links` |

System types are shared rows in `item_types` with `userId = NULL`. The Prisma schema also supports per-user custom types (`ItemType.userId`), but there is no custom-type management UI yet.

> File and Image rows show a `PRO` badge in the sidebar. Billing and Pro gating are not implemented, so all features are currently available to every user during development.

### Item Lifecycle

**Create**

- Open the new-item dialog from the top bar (`New item`) or from a type page (`New snippet`, `New prompt`, etc.).
- The dialog supports all seven system types and preselects the type when opened from a type page.
- Title is required. Description, tags, and collections are optional.
- Type-specific fields:
  - Snippet / Command: content + language.
  - Prompt / Note: Markdown content.
  - Link: validated `http(s)` URL.
  - File / Image: uploaded R2 object key + original file name.
- Tags are entered as a comma-separated list, trimmed, deduplicated, and connected or created in the database.
- Items can be assigned to zero, one, or many collections while creating.

**Read**

- Item cards show type, title, description, collection name, timestamps, favorite state, pin state, and a quick-copy button.
- Clicking a card opens the item drawer. Inner links and buttons are exempt so the type badge, quick copy, and file download remain usable.
- Type pages render a two-column card grid, an image gallery for images, or a single-column file list for files.
- The drawer fetches full detail from `GET /api/items/[id]`, including tags and collections.

**Update**

- The drawer has an inline edit mode with Save / Cancel actions.
- Editable fields: title, description, tags, content, language, URL, and collection memberships (where applicable to the type).
- Type, timestamps, and the uploaded attachment itself are display-only.
- Save is disabled when the title is empty. The server action validates with Zod and enforces ownership.
- Favorite and pin can be toggled independently from the drawer toolbar without entering edit mode.

**Delete**

- Delete opens an `AlertDialog` with the item title and explicit Cancel / Delete actions.
- On success the drawer closes, the item cache entry is evicted, the dashboard and type page refresh, and a global Sonner toast confirms the deletion.
- R2 cleanup is best-effort and never blocks the database delete.

**Quick copy**

- Every item card has a copy button that copies `content ?? url ?? title`, matching the drawer toolbar behavior.
- The button shows a check icon after copying and falls back to a hidden textarea when the Clipboard API is unavailable.

### Editors and Content

**Monaco Editor**

- Used for snippets and commands in the create dialog, drawer display, and drawer edit form.
- Custom `devstash-dark` theme with a violet-black background and themed scrollbars.
- macOS-style traffic-light dots, language label, copy button with check feedback, read-only mode, and a fluid height capped at 400px.
- Language aliases are normalized through `src/lib/code-language.ts` with a `plaintext` fallback.

**Markdown Editor**

- Used for prompts and notes.
- Write / Preview tablist with a copy button and check feedback.
- Rendered with `react-markdown` + `remark-gfm`.
- Custom `.markdown-preview` styles in `globals.css` cover headings, code blocks, inline code, lists, blockquotes, links, and tables.
- The Write pane auto-grows from a 180px minimum to a 400px maximum.

**Plain text fallback**

- Unknown or future types fall back to a textarea/preview path rather than breaking the drawer.

### File and Image Uploads

File and image items are stored in Cloudflare R2 (S3-compatible object storage).

| Kind | Max size | Allowed extensions |
| --- | --- | --- |
| Image | 5 MB | `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.svg` |
| File | 10 MB | `.pdf`, `.txt`, `.md`, `.json`, `.yaml`, `.yml`, `.xml`, `.csv`, `.toml`, `.ini` |

- Uploads use `POST /api/uploads` with a multipart body (`file` + `kind`).
- The client shows drag-and-drop, browse, real XHR progress, cancel, image preview, file name, and size.
- Object keys are per-user and unguessable: `<userId>/<random>.<ext>`.
- Downloads go through `GET /api/items/[id]/download`, a same-origin proxy that enforces ownership and works with a private bucket. `?disposition=inline` renders images in the browser; the default is an attachment download.
- Deleting a file/image item attempts to remove the R2 object; failure is logged but does not fail the delete.
- Without R2 credentials, text and link items still work; uploads return a clear "File uploads are not configured" error.

### Collections

- Collections group items through a many-to-many join table.
- Create a collection from the top bar (`New collection`). Name is required; description is optional.
- Assign items to collections from the create dialog or drawer edit form using a multi-select dropdown.
- The dashboard shows the six most recently updated collections with item counts, distinct type labels, and the dominant type color as a left accent.
- The sidebar shows favorite collections first (gold star) and then recent non-favorites with item counts and dominant-color dots.
- Collection favorites are stored in the database and displayed in the sidebar. There is no collection favorite toggle UI yet.
- Collection detail pages (`/collections` and `/collections/[id]`) are not implemented yet; links to them exist in the sidebar and dashboard but currently have no matching routes.

### Dashboard and Navigation

- Time-aware greeting (`Good morning`, `Good afternoon`, `Good evening`) using the signed-in user's first name.
- Three stats cards: total items (with items added this month), collections (with favorites), and pinned items.
- Pinned section: up to six pinned items, ordered by most recently updated.
- Collections section: up to six recently updated collections.
- Recent items section: up to ten most recently created items.
- Empty states with calls to action when a section has no data.
- Collapsible desktop sidebar and mobile slide-out sheet.
- Sticky top bar with search input, `⌘K` / `Ctrl+K` focus shortcut, New item, New collection, and account menu.
- The search input is present and keyboard-accessible, but querying is not implemented yet.
- Sidebar item types link to `/items/[type]`; collection links target the planned collection routes.
- Root `/` redirects to `/dashboard`.

### Authentication and Accounts

Authentication uses NextAuth v5 (Auth.js) with the Prisma adapter and JWT sessions.

**Providers**

- Email + password credentials.
- GitHub OAuth.

**Registration**

- `POST /api/auth/register` validates name, email, password, and confirmation.
- Passwords must be 8–128 characters and are hashed with bcrypt at 12 rounds.
- Duplicate emails return `409`.
- When email verification is enabled, the user is created unverified, a single-use 24-hour token is created, and a Resend email is sent.

**Email verification**

- `GET /api/auth/verify-email?token=...` validates the token, checks expiry, atomically consumes it, and marks the user verified.
- `POST /api/auth/resend-verification` returns a generic response to avoid account enumeration and enforces a 60-second cooldown.
- Credentials sign-in is blocked for unverified users with a dedicated error and resend link.
- `EMAIL_VERIFICATION_ENABLED=false` (or `0` / `no`) disables the whole flow: registration creates pre-verified users, sign-in skips the unverified gate, and verify/resend endpoints short-circuit.

**Password reset**

- `POST /api/auth/forgot-password` returns a generic success response and sends a single-use reset link.
- Reset tokens use the existing `VerificationToken` model under a namespaced identifier (`password-reset:<email>`), so they never clobber verification tokens.
- Reset tokens expire after one hour. Requests have a 60-second cooldown.
- `POST /api/auth/reset-password` validates the new password, atomically consumes the token, hashes with bcrypt, and updates the user.
- OAuth-only accounts can use password reset to set a password.

**Profile**

- `/profile` shows avatar or initials, name, email, member-since date, and usage stats.
- Password accounts can change their password after verifying the current one.
- OAuth-only accounts see a hint to set a password through the reset flow.
- Account deletion requires typing the account email, cascades through the schema, and signs the client out.

**Authorization**

- `src/proxy.ts` protects `/dashboard/*`, `/items/*`, and `/profile`, redirecting unauthenticated users to `/sign-in?callbackUrl=...`.
- Layouts and pages re-check `auth()` as a second layer.
- Every database query and mutation is scoped by `userId`.
- Item detail, item update, item delete, and file downloads verify ownership and return not-found responses rather than leaking existence.

**Rate limiting**

Upstash Redis sliding-window limits are applied to auth endpoints when configured:

| Action | Limit | Key |
| --- | --- | --- |
| Login | 5 requests / 15 minutes | IP + email |
| Register | 3 requests / 1 hour | IP |
| Forgot password | 3 requests / 1 hour | IP |
| Reset password | 5 requests / 15 minutes | IP |
| Resend verification | 3 requests / 15 minutes | IP + email |

When Upstash is not configured or errors, rate limiting fails open so local development and outages do not lock users out. 429 responses include a `Retry-After` header.

### UX and Accessibility

- Dark mode is the default and currently hardcoded; a light-mode toggle is not implemented.
- Geist Sans and Geist Mono via `next/font`.
- Tailwind CSS v4 with shadcn/ui and Radix primitives.
- Responsive layouts for desktop, tablet, and mobile.
- Subtle 200ms hover elevation on cards.
- Skeleton loading states via `loading.tsx` and `<Suspense>`.
- Error and not-found boundaries for dashboard and item routes.
- Sonner toasts for successful and failed mutations.
- Keyboard-accessible drawers, dialogs, menus, dropdowns, and tablists.
- Search has a screen-reader label, `aria-label`, and `⌘K` / `Ctrl+K` focus handler.
- Icon-only controls include `sr-only` labels or `aria-label`.
- Dynamic item-type colors pass through `sanitizeColor()` before being used in styles.
- Favorite stars use direct SVG `fill`/`stroke` values so the gold state renders consistently.

### Planned Features

| Feature | Status | Notes |
| --- | --- | --- |
| Search UI | Planned | Top-bar input exists; querying is not wired |
| Collection list/detail pages | Planned | `/collections` and `/collections/[id]` routes are not built |
| Collection favorite toggle | Planned | Favorite state is stored and displayed, not editable |
| File/image replacement | Planned | Attachments can be uploaded on create and downloaded; edit does not replace them |
| Custom item types | Planned | Schema supports per-user types; no management UI |
| Stripe subscriptions | Planned | `isPro` and Stripe fields exist in the schema; no billing flow |
| Pro feature gating | Planned | File/Image show a PRO badge; access is currently open |
| AI auto-tagging | Planned | Requires OpenAI integration |
| AI summaries | Planned | Requires OpenAI integration |
| AI "Explain this code" | Planned | Requires OpenAI integration |
| Prompt optimizer | Planned | Requires OpenAI integration |
| Import code from file | Planned | Not implemented |
| Export JSON/ZIP | Planned | Not implemented |
| Recently used tracking | Planned | Dashboard "Recent items" currently means most recently created |
| Bulk actions and settings | Planned | Not implemented |
| CI/CD pipeline | Not configured | Verification is local |

---

## Tech Stack

| Category | Technology | Notes |
| --- | --- | --- |
| Framework | Next.js 16.3.5 | App Router, Server Components, Server Actions, route handlers |
| UI runtime | React 19.2.8 | Client components only where interactivity is needed |
| Language | TypeScript 5.x | Strict mode, no `any` |
| Database | Neon PostgreSQL | Serverless Postgres |
| ORM | Prisma 7.10.0 | `prisma-client` generator, `PrismaPg` adapter, migrations only |
| Authentication | NextAuth 5.0.0-beta.32 | Credentials + GitHub, Prisma adapter, JWT sessions |
| Styling | Tailwind CSS 4 + shadcn/ui | CSS-first theme in `src/app/globals.css`; Radix primitives |
| Icons | Lucide React | Type icons and UI icons |
| Code editor | `@monaco-editor/react` 4.7.0 | Snippets and commands |
| Markdown | `react-markdown` 10.1.0 + `remark-gfm` 4.0.1 | Prompts and notes |
| File storage | Cloudflare R2 | S3-compatible, accessed with `@aws-sdk/client-s3` |
| Email | Resend 6.32.0 | Verification and password-reset emails |
| Rate limiting | Upstash Redis + Ratelimit | Sliding-window auth limits |
| Validation | Zod 4.6.5 | Shared schemas at action boundaries |
| Password hashing | bcryptjs 3.0.3 | 12 rounds |
| Toasts | Sonner 2.0.8 | Global and drawer-local feedback |
| Testing | Vitest 3.2.7 + jsdom 26.1.0 | Unit tests for actions, queries, schemas, utilities |
| Linting | ESLint 9 + `eslint-config-next` | Flat config |
| Package manager | npm | `package-lock.json` committed |

---

## Architecture

```mermaid
flowchart TB
    Browser["Browser / mobile browser"]

    subgraph Next["Next.js 16 App Router"]
        Proxy["src/proxy.ts<br/>route protection"]
        RSC["Server Components<br/>direct Prisma reads"]
        Actions["Server Actions<br/>item + collection mutations"]
        Routes["Route Handlers<br/>auth, uploads, downloads, profile"]
        Auth["NextAuth v5<br/>credentials + GitHub"]
    end

    subgraph Data["Data and services"]
        Prisma["Prisma 7 client"]
        Neon[("Neon PostgreSQL")]
        R2[("Cloudflare R2")]
        Resend["Resend"]
        Upstash[("Upstash Redis")]
    end

    Browser --> Proxy
    Proxy --> RSC
    Browser --> Routes
    Browser --> Actions
    RSC --> Prisma
    Actions --> Prisma
    Routes --> Prisma
    Auth --> Prisma
    Prisma --> Neon
    Routes --> R2
    Actions --> R2
    Routes --> Resend
    Routes --> Upstash
```

### Request Flow

**Reads**

1. A request reaches a protected route.
2. `src/proxy.ts` redirects unauthenticated users to `/sign-in`.
3. The layout calls `auth()` and redirects again if there is no session.
4. The page calls a query helper in `src/lib/db/*`.
5. The helper runs a Prisma query scoped by `userId` and returns a typed view model.
6. Server Components render the data directly. Client components receive only the props they need.

**Writes and API calls**

1. A client component submits a Server Action (item CRUD or collection creation) or calls a route handler (auth, uploads, downloads, profile).
2. The action/route calls `auth()` and rejects unauthenticated requests.
3. Input is validated with Zod.
4. The query helper enforces ownership by including `userId` in the `where` clause.
5. Prisma writes to Neon.
6. The action returns `{ success, data?, error? }`; the client shows a toast, closes the drawer/dialog, and calls `router.refresh()`.

**Uploads**

1. The client sends a multipart request to `POST /api/uploads`.
2. The route authenticates the user, validates size/extension/MIME, and builds a per-user R2 key.
3. The file bytes are uploaded to R2.
4. The returned key becomes `Item.fileUrl` when the item is created.
5. Downloads are proxied through the app so the bucket can stay private and ownership can be checked.

### Key Architectural Decisions

- **Server Components by default.** `'use client'` is limited to interactive pieces such as the drawer, dialogs, editors, dropdowns, and top bar.
- **Server Actions for mutations.** Item CRUD and collection creation use Server Actions with a consistent `{ success, data, error }` result.
- **Route handlers for HTTP-specific work.** Auth callbacks, uploads with progress, file downloads, password changes, and account deletion use API routes.
- **Zod at the boundary.** `createItemSchema`, `updateItemSchema`, `updateItemFlagSchema`, and `createCollectionSchema` are the source of truth for input normalization and validation.
- **Per-user scoping everywhere.** Queries take `userId`; ownership checks return `null`/`404` instead of leaking another user's data.
- **Split NextAuth config.** `src/auth.config.ts` is edge-safe for the proxy; `src/auth.ts` contains the Prisma adapter and bcrypt logic and runs in the Node runtime.
- **React `cache()` for dashboard reads.** Stats and sidebar queries are deduplicated within a request.
- **`force-dynamic` for per-user pages.** Dashboard and item pages always render fresh data.
- **Migrations only.** The schema is managed with `prisma migrate dev` / `prisma migrate deploy`, never `prisma db push`.
- **Fail-open optional services.** Rate limiting allows requests when Upstash is unconfigured; R2 uploads fail clearly when credentials are missing; email verification can be disabled with a flag.
- **No interactive transactions on the Neon pooler.** Token consumption uses conditional `deleteMany` gates to get atomic single-use behavior without the pooler transaction issues.

---

## Data Model

### Entities

```mermaid
erDiagram
    USER ||--o{ ITEM : owns
    USER ||--o{ COLLECTION : owns
    USER ||--o{ ITEMTYPE : "custom types"
    USER ||--o{ ACCOUNT : links
    USER ||--o{ SESSION : has
    ITEMTYPE ||--o{ ITEM : classifies
    ITEM ||--o{ ITEMCOLLECTION : belongs_to
    COLLECTION ||--o{ ITEMCOLLECTION : contains
    ITEM }o--o{ TAG : tagged_with
    COLLECTION }o--o| ITEMTYPE : "default type"
```

| Model | Purpose |
| --- | --- |
| `User` | Account, profile, `isPro`, Stripe placeholders, relations to items, collections, types, accounts, and sessions |
| `Account` | NextAuth OAuth account link |
| `Session` | NextAuth session model (JWT strategy is used, but the adapter schema is present) |
| `VerificationToken` | Single-use email verification tokens and namespaced password-reset tokens |
| `Item` | Core knowledge item: title, description, content, URL, file metadata, language, favorite/pin flags, timestamps, owner, type, tags, collections |
| `ItemType` | System type (`userId = NULL`) or future per-user custom type, with name, icon, color, and `isSystem` |
| `Collection` | User-owned grouping with name, description, favorite flag, and optional default type |
| `ItemCollection` | Many-to-many join with `addedAt` |
| `Tag` | Globally unique tag names connected to items through the `ItemTags` relation |

Indexes support the dashboard and sidebar queries:

- `Item`: `userId`, `itemTypeId`, `createdAt`, `updatedAt`, `(isPinned, updatedAt)`, `(isFavorite, updatedAt)`.
- `Collection`: `userId`, `updatedAt`, `(isFavorite, updatedAt)`.

### Content Types and Type Mapping

The `ContentType` enum determines which fields an item uses:

| `ContentType` | Item types | Stored fields |
| --- | --- | --- |
| `TEXT` | Snippet, Prompt, Command, Note | `content`, optional `language` |
| `FILE` | File, Image | `fileUrl` (R2 key), `fileName`, `fileSize` |
| `URL` | Link | `url` |

Additional model notes:

- System item types are seeded once and shared by all users. The unique constraint on `(name, userId)` treats `NULL` values as distinct in PostgreSQL, so the seed uses `findFirst` + `create` rather than `upsert`.
- `Collection.defaultTypeId` is reserved for a future default-type feature and is not surfaced in the UI.
- `User.isPro`, `stripeCustomerId`, and `stripeSubscriptionId` are reserved for billing; no Stripe flow exists yet.
- `VerificationToken` has no `createdAt` column; cooldowns are inferred from remaining token lifetime.
- Password-reset tokens are stored under `password-reset:<email>` so they are isolated from verification tokens for the same email.

---

## Project Structure

```text
devstash/
├── prisma/
│   ├── migrations/                  # SQL migrations (apply with prisma migrate)
│   ├── schema.prisma                # Data model
│   ├── seed.ts                      # Idempotent demo seed
│   └── seed-data.ts                 # Seed collections, items, and system types
├── scripts/
│   └── test-db.ts                   # Database connectivity + seed assertions (npm run db:test)
├── e2e/
│   └── dashboard.spec.ts            # Optional Playwright smoke spec
├── context/
│   ├── project-overview.md          # Product spec and design references
│   ├── coding-standards.md          # TypeScript, React, Next.js, Tailwind rules
│   ├── ai-interaction.md            # Development workflow
│   ├── current-feature.md           # Active feature + history
│   ├── features/                    # Feature specs
│   └── screenshots/                 # Dashboard and drawer design references
├── docs/
│   ├── item-crud-architecture.md
│   ├── item-types.md
│   └── audit-results/
│       └── AUTH_SECURITY_REVIEW.md
├── src/
│   ├── actions/
│   │   ├── collections.ts           # createCollection Server Action
│   │   └── items.ts                 # create/update/flag/delete item actions
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── [...nextauth]/route.ts
│   │   │   │   ├── register/route.ts
│   │   │   │   ├── verify-email/route.ts
│   │   │   │   ├── resend-verification/route.ts
│   │   │   │   ├── forgot-password/route.ts
│   │   │   │   └── reset-password/route.ts
│   │   │   ├── items/
│   │   │   │   ├── [id]/route.ts
│   │   │   │   └── [id]/download/route.ts
│   │   │   ├── profile/
│   │   │   │   ├── change-password/route.ts
│   │   │   │   └── delete-account/route.ts
│   │   │   └── uploads/route.ts
│   │   ├── dashboard/
│   │   │   ├── error.tsx
│   │   │   ├── layout.tsx
│   │   │   ├── loading.tsx
│   │   │   ├── not-found.tsx
│   │   │   └── page.tsx
│   │   ├── items/
│   │   │   ├── [type]/
│   │   │   │   ├── loading.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── layout.tsx
│   │   │   └── not-found.tsx
│   │   ├── sign-in/
│   │   ├── register/
│   │   ├── check-email/
│   │   ├── verify-email/
│   │   ├── forgot-password/
│   │   ├── reset-password/
│   │   ├── profile/
│   │   ├── globals.css              # Tailwind v4 theme + Markdown preview styles
│   │   ├── layout.tsx               # Root layout, fonts, Toaster
│   │   └── page.tsx                 # Redirects to /dashboard
│   ├── components/
│   │   ├── auth/                    # AuthShell, sign-in/register/reset forms, avatar
│   │   ├── collections/             # CollectionCreateDialog
│   │   ├── dashboard/               # Shell, top bar, stats, sections, sidebar/
│   │   ├── items/                   # Drawer, cards, editors, upload, dropdowns
│   │   ├── profile/                 # ProfileStats, password + delete sections
│   │   └── ui/                      # shadcn/ui primitives
│   ├── hooks/
│   │   └── useMediaQuery.ts
│   ├── lib/
│   │   ├── db/                      # Per-user Prisma query helpers
│   │   ├── item-create.ts           # Create-item Zod schema
│   │   ├── item-update.ts           # Update/flag schemas + field helpers
│   │   ├── item-copy.ts             # Card copy text helper
│   │   ├── collection-create.ts     # Collection Zod schema
│   │   ├── file-upload.ts           # Upload constraints and pure helpers
│   │   ├── r2.ts                    # Server-only R2 client
│   │   ├── email.ts                 # Server-only Resend sender
│   │   ├── verification.ts          # Token/expiry/cooldown helpers
│   │   ├── rate-limit.ts            # Upstash limiter + 429 helpers
│   │   ├── constants.ts             # Shared constants and color allowlist
│   │   ├── logger.ts                # Centralized server logging
│   │   ├── names.ts                 # Name/initials helpers
│   │   ├── prisma.ts                # Prisma singleton + PrismaPg adapter
│   │   └── utils.ts                 # cn() and small utilities
│   ├── types/
│   │   ├── next-auth.d.ts           # Session/JWT id augmentation
│   │   └── user.ts                  # TopBarUser
│   ├── auth.ts                      # Node-runtime NextAuth config
│   ├── auth.config.ts               # Edge-safe provider config for proxy
│   └── proxy.ts                     # Route protection (Next.js 16 named export)
├── .env.example                     # Safe environment template
├── components.json                  # shadcn/ui config
├── eslint.config.mjs                # ESLint flat config
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── prisma7.config.ts                # Prisma 7 config (schema, migrations, seed)
├── tsconfig.json
└── vitest.config.ts
```

---

## Getting Started

### Prerequisites

- **Node.js 20.9 or newer** (Next.js 16 requirement).
- **npm** (the repository includes `package-lock.json`).
- **PostgreSQL** — Neon is recommended and used by the project. A local PostgreSQL instance works too.
- Optional accounts/services for the full feature set:
  - GitHub OAuth app for GitHub sign-in.
  - Resend account for verification and password-reset emails.
  - Upstash Redis database for auth rate limiting.
  - Cloudflare R2 bucket for file and image uploads.

### 1. Clone and Install

```bash
git clone <repository-url> devstash
cd devstash
npm install
```

### 2. Configure Environment Variables

Copy the template and fill in the values:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Never commit `.env`. The repository ignores `.env*` files except `.env.example`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Neon PostgreSQL connection string. Use the pooled host for the running app; use the direct host if `prisma migrate dev` fails through the pooler. |
| `AUTH_SECRET` | Yes | NextAuth signing secret. Generate with `npx auth secret`. |
| `AUTH_GITHUB_ID` | For GitHub sign-in | GitHub OAuth app client ID. |
| `AUTH_GITHUB_SECRET` | For GitHub sign-in | GitHub OAuth app client secret. |
| `AUTH_TRUST_HOST` | For `next start` | Set to `true` when running production mode locally or on a host that is not auto-trusted. |
| `EMAIL_VERIFICATION_ENABLED` | No | Enabled by default when unset. Set to `false`, `0`, or `no` to disable verification, create pre-verified users, and skip verify/resend endpoints. |
| `RESEND_API_KEY` | For email features | Resend API key used for verification and password-reset emails. |
| `EMAIL_FROM` | For email features | Sender address, e.g. `DevStash <onboarding@resend.dev>`. |
| `NEXT_PUBLIC_APP_URL` | For email links | Public base URL used to build verification and reset links. Falls back to the request origin when unset. |
| `UPSTASH_REDIS_REST_URL` | No | Upstash REST URL. When unset, auth rate limiting fails open. |
| `UPSTASH_REDIS_REST_TOKEN` | No | Upstash REST token. |
| `R2_ACCOUNT_ID` | For uploads | Cloudflare account ID. |
| `R2_ACCESS_KEY_ID` | For uploads | R2 access key ID. |
| `R2_SECRET_ACCESS_KEY` | For uploads | R2 secret access key. |
| `R2_BUCKET_NAME` | For uploads | R2 bucket name. |
| `R2_PUBLIC_URL` | No | Optional public bucket URL. The app normally downloads through the authenticated proxy. |

Example database URL shape (use your own values):

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST-pooler.REGION.aws.neon.tech/DATABASE?sslmode=verify-full&channel_binding=require"
```

The Prisma client normalizes legacy `sslmode` values to `verify-full` to keep the secure behavior expected by current `pg` versions.

### 3. Set Up the Database

Generate the Prisma client, apply migrations, and seed demo data:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

Verify connectivity, system types, and demo data:

```bash
npm run db:test
```

Useful database commands:

```bash
npm run prisma:migrate:status   # Check whether migrations are in sync
npm run prisma:studio           # Open Prisma Studio
npm run prisma:validate         # Validate the schema
```

> **Important:** Use Prisma migrations for every schema change. Do not use `prisma db push` or edit the database structure directly.

If `prisma migrate dev` fails through the Neon pooler, run it with the direct (non-pooler) connection string, then switch the app back to the pooled URL.

### 4. Run the App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The root route redirects to `/dashboard`; unauthenticated users are redirected to `/sign-in`.

For a production-mode local check:

```bash
npm run build
npm run start
```

Set `AUTH_TRUST_HOST=true` in `.env` before `npm run start` if you are running production mode on localhost.

### 5. Demo Data

`npm run prisma:seed` is idempotent and creates:

- 7 system item types.
- A verified demo user: `demo@devstash.io`.
- 5 collections: React Patterns, AI Workflows, DevOps, Terminal Commands, Design Resources.
- 18 items: 4 snippets, 3 prompts, 5 commands, and 6 links.
- Favorites and pinned flags used by the dashboard.

The demo user's password is defined in `prisma/seed.ts`. It is intentionally not duplicated here; change it before exposing the app to anyone else.

To use a fresh account instead, register through `/register`. If email verification is enabled and Resend is not configured, set `EMAIL_VERIFICATION_ENABLED=false` for local development or use the Resend test-mode limitations described below.

### Optional Integrations

**GitHub OAuth**

1. Create a GitHub OAuth app.
2. Set the homepage URL to `http://localhost:3000`.
3. Set the callback URL to `http://localhost:3000/api/auth/callback/github`.
4. Add the client ID and secret as `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET`.
5. For production, add the production callback URL as well.

**Resend email**

1. Create a Resend API key and set `RESEND_API_KEY`.
2. Set `EMAIL_FROM` to a verified sender.
3. Set `NEXT_PUBLIC_APP_URL` to the app origin used in links.
4. Until a domain is verified, Resend test mode only delivers to the account owner's email. Use `EMAIL_VERIFICATION_ENABLED=false` locally if you do not need real email delivery.

**Upstash Redis**

1. Create an Upstash Redis database.
2. Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
3. Limits are defined in `src/lib/constants.ts` and enforced by `src/lib/rate-limit.ts`.
4. If the variables are missing, requests are allowed (fail-open).

**Cloudflare R2**

1. Create an R2 bucket.
2. Create an S3 API token with access to the bucket.
3. Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME`.
4. Optionally set `R2_PUBLIC_URL` if you want public links; downloads normally go through the authenticated proxy.
5. File and image items require R2. Text and link items do not.

---

## Available Scripts

| Script | Command | Description |
| --- | --- | --- |
| `npm run dev` | `next dev` | Start the development server |
| `npm run build` | `next build` | Create a production build |
| `npm run start` | `next start` | Start the production server |
| `npm run lint` | `eslint` | Run ESLint with the flat config |
| `npm run test` | `vitest run` | Run the unit test suite once |
| `npm run test:watch` | `vitest` | Run Vitest in watch mode |
| `npm run prisma:generate` | `prisma generate` | Generate the Prisma client into `generated/prisma` |
| `npm run prisma:migrate` | `prisma migrate dev` | Create/apply development migrations |
| `npm run prisma:migrate:deploy` | `prisma migrate deploy` | Apply committed migrations in production |
| `npm run prisma:migrate:status` | `prisma migrate status` | Show migration status |
| `npm run prisma:seed` | `prisma db seed` | Run the idempotent demo seed |
| `npm run prisma:studio` | `prisma studio` | Open Prisma Studio |
| `npm run prisma:validate` | `prisma validate` | Validate `schema.prisma` |
| `npm run db:test` | `tsx scripts/test-db.ts` | Check connectivity and assert demo seed data |

There is no `typecheck` script. Run TypeScript directly:

```bash
npx tsc --noEmit
```

---

## Testing and Quality

### Unit Tests

```bash
npm run test        # single run
npm run test:watch  # watch mode
```

- Vitest runs in a jsdom environment.
- Tests live next to source files as `*.test.ts` or `*.test.tsx`.
- The suite focuses on server actions, database query helpers, Zod schemas, and pure utilities.
- External services are mocked with `vi.mock()` where needed.
- Time-dependent helpers use controlled dates or fake timers.

### Verification Workflow

Before considering a change complete, run:

```bash
npm run lint
npx tsc --noEmit
npm run test
npm run build
```

For database or seed changes, also run:

```bash
npm run db:test
```

`npm run build` is also useful for catching Tailwind CSS ordering issues that do not appear in development mode.

### End-to-End

An optional Playwright smoke spec lives at `e2e/dashboard.spec.ts`. Playwright is not currently listed in `package.json` and is not wired into CI. To use it, install `@playwright/test`, add a Playwright config, and run:

```bash
npx playwright test
```

### CI

There is no CI workflow checked into this repository. All verification is local.

---

## API Reference

### Server Actions

Server Actions live in `src/actions/` and return a consistent result shape:

```ts
{ success: boolean; data?: T; error?: string }
```

| Action | Input | Behavior |
| --- | --- | --- |
| `createItem(input)` | `createItemSchema` | Authenticates, validates, resolves the item type, creates the item, connects tags and owned collections |
| `updateItem(itemId, input)` | `updateItemSchema` | Authenticates, validates, updates fields, replaces tags/collections when provided, returns the updated detail |
| `updateItemFlag(itemId, input)` | `{ field: "isFavorite" \| "isPinned", value: boolean }` | Authenticates, validates the strict field enum, updates one flag |
| `deleteItem(itemId)` | Item id | Authenticates, deletes only the owner's item, best-effort R2 cleanup |
| `createCollection(input)` | `createCollectionSchema` | Authenticates, validates, creates a collection scoped to the user |

Actions return `Not authenticated` when there is no session. Item update, flag, and delete return `Item not found` when ownership checks fail; `createItem` returns `Item type not found` when the type cannot be resolved.

### Route Handlers

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `GET`, `POST` | `/api/auth/[...nextauth]` | Public | NextAuth handlers (sign-in, callback, sign-out, session) |
| `POST` | `/api/auth/register` | Public | Create a credentials account, optionally send verification email |
| `GET` | `/api/auth/verify-email?token=...` | Public | Validate and consume a verification token |
| `POST` | `/api/auth/resend-verification` | Public | Resend a verification email with cooldown and generic response |
| `POST` | `/api/auth/forgot-password` | Public | Send a password-reset email with cooldown and generic response |
| `POST` | `/api/auth/reset-password` | Public | Validate and consume a reset token, update the password |
| `POST` | `/api/profile/change-password` | Session | Verify current password and set a new one |
| `DELETE` | `/api/profile/delete-account` | Session | Delete the account after typed email confirmation |
| `POST` | `/api/uploads` | Session | Validate and upload one file/image to R2; returns the object key |
| `GET` | `/api/items/[id]` | Session | Full item detail for the drawer; owner-scoped |
| `GET` | `/api/items/[id]/download` | Session | Proxy an R2 object; `?disposition=inline` for preview |

Mutating endpoints return JSON with `{ success, error? }` on failure. The download endpoint streams file bytes with `Content-Type`, `Content-Disposition`, `Content-Length` (when available), and private cache headers.

### Page Routes

| Route | Access | Description |
| --- | --- | --- |
| `/` | Public | Redirects to `/dashboard` |
| `/dashboard` | Session | Overview with stats, pinned items, collections, and recent items |
| `/items/[type]` | Session | Type-filtered library: cards, image gallery, or file list |
| `/profile` | Session | Account info, usage stats, password change, account deletion |
| `/sign-in` | Public | Credentials sign-in and GitHub button |
| `/register` | Public | Account registration with password checklist |
| `/check-email` | Public | Post-registration verification instructions |
| `/verify-email` | Public | Verification link landing page with success/expired/invalid states |
| `/forgot-password` | Public | Request a password-reset email |
| `/reset-password` | Public | Set a new password from a reset link |
| `/collections`, `/collections/[id]` | Planned | Not implemented yet |

---

## Deployment

DevStash is a standard Next.js application and can be deployed to Vercel or any Node.js host that supports Next.js 16.

### Deployment Checklist

1. **Provision the production database.** Create a Neon production branch (or another PostgreSQL database) and keep its connection string separate from development.
2. **Apply migrations before starting the new version:**

   ```bash
   npm run prisma:migrate:deploy
   ```

3. **Set environment variables** in the hosting provider:
   - Required: `DATABASE_URL`, `AUTH_SECRET`.
   - For GitHub sign-in: `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`.
   - For production mode on a self-hosted host: `AUTH_TRUST_HOST=true`.
   - For email: `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_APP_URL`.
   - For rate limiting: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
   - For uploads: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, optional `R2_PUBLIC_URL`.
4. **Generate the Prisma client during the build.** The generated client lives in `generated/prisma` and is not committed. A safe build command is:

   ```bash
   npm run prisma:generate && npm run build
   ```

5. **Start the app** with `npm run start` or the platform's Next.js runtime.
6. **Configure the GitHub OAuth callback** for the production origin:
   `https://your-domain.com/api/auth/callback/github`.
7. **Verify** the deployment with a smoke test: sign in, create an item, open the drawer, favorite/pin it, upload a file (if R2 is configured), and check the profile page.

### Production Notes

- Never run `prisma migrate dev` against production. Use `prisma migrate deploy`.
- Use the pooled Neon connection string for the running app; use the direct host for migrations if the pooler blocks them.
- `AUTH_TRUST_HOST=true` is required for `next start` on localhost and on hosts where Auth.js does not automatically trust the origin.
- There is no CI/CD pipeline in the repository. Add one before relying on automated deployments.
- R2, Resend, and Upstash are optional for a minimal deployment, but the corresponding features will be unavailable or fail open without them.

---

## Security Notes

- **Password storage:** bcrypt with 12 rounds. Password hashes are never returned by profile queries.
- **Authentication:** NextAuth v5 with a Prisma adapter and JWT sessions. The edge-safe config is separated from the Node-runtime adapter/bcrypt config.
- **Authorization:** every item and collection read/write and every file download is scoped by the authenticated `userId`. Ownership failures return not-found responses (HTTP `404` where applicable) rather than revealing that another user's resource exists.
- **Route protection:** `src/proxy.ts` redirects unauthenticated requests from protected routes; layouts and pages re-check the session.
- **Input validation:** Zod schemas normalize blanks, validate URLs (`http`/`https` only), deduplicate tags, and restrict flag updates to a strict field enum.
- **Email tokens:** verification tokens are single-use and expire after 24 hours; reset tokens expire after 1 hour. Consumption uses a conditional `deleteMany` gate for atomicity.
- **Rate limiting:** auth endpoints use Upstash sliding windows. The limiter fails open when unconfigured, so production deployments should configure Upstash.
- **Uploads:** file size, extension, and MIME allowlists are enforced server-side. Object keys are per-user and unguessable. Downloads are proxied through an authenticated route so the bucket can remain private.
- **CSS injection:** dynamic item-type colors pass through `sanitizeColor()` before use.
- **Secrets:** `.env` files are gitignored; `.env.example` contains placeholders only. Never commit real credentials.
- **Development caveat:** this is an active-development project. Perform a dedicated security review before exposing it to untrusted users.

---

## Development Conventions

The full standards live in `context/coding-standards.md`. The important rules:

- **TypeScript:** strict mode, no `any`, explicit interfaces for props and data models.
- **React:** functional components only, focused components, custom hooks for reusable logic.
- **Next.js:** Server Components by default; `'use client'` only for interactivity, hooks, or browser APIs.
- **Mutations:** Server Actions for form submissions and simple mutations; route handlers for webhooks, uploads with progress, long-running work, specific status codes/headers, future mobile/CLI clients, and third-party integrations.
- **Data fetching:** server components fetch directly with Prisma; client components use Server Actions.
- **Validation:** all inputs are validated with Zod at the boundary.
- **Error handling:** try/catch in Server Actions, `{ success, data, error }` results, user-friendly messages via toast.
- **Database:** Prisma migrations only. Run `prisma migrate status` before committing schema changes.
- **Tailwind CSS v4:** no `tailwind.config.ts` or `tailwind.config.js`; theme configuration belongs in `src/app/globals.css` using `@theme`.
- **File organization:** components in `src/components/[feature]/`, pages in `src/app/[route]/page.tsx`, actions in `src/actions/`, types in `src/types/`, utilities in `src/lib/`.
- **Naming:** PascalCase components, camelCase functions, SCREAMING_SNAKE_CASE constants.
- **Tests:** Vitest, colocated with source, focused on server actions and utilities rather than components.
- **Branches and commits:** use `feature/[name]` or `fix/[name]` branches and conventional commit messages (`feat:`, `fix:`, `chore:`).

---

## Roadmap and Known Gaps

| Area | Current state | Next step |
| --- | --- | --- |
| Search | Top-bar input with `⌘K` focus; no query execution | Add full-text search across titles, content, tags, and types |
| Collection pages | Sidebar and dashboard link to `/collections` and `/collections/[id]`; routes are not built | Build collection list and detail pages |
| Collection favorites | `isFavorite` is stored and displayed; no toggle UI | Add a favorite action on collection cards/pages |
| Collection edit/delete | Create and assignment work; no edit/delete UI | Add edit and delete flows with confirmation |
| File/image editing | Upload and download work; edit does not replace attachments | Add replacement/removal flows |
| Custom types | Schema supports `ItemType.userId`; no management UI | Build custom-type creation and editing |
| Pro gating | File/Image show a PRO badge; all features are open | Integrate Stripe and enforce limits |
| AI features | Not implemented | Add OpenAI-backed tagging, summaries, code explanation, and prompt optimization |
| Import/export | Not implemented | Add file import and JSON/ZIP export |
| Recently used | Dashboard "Recent items" is ordered by `createdAt` | Add usage tracking or switch to `updatedAt` semantics |
| Bulk actions/settings | Not implemented | Add multi-select actions and user settings |
| CI/CD | No workflow checked in | Add lint, typecheck, test, and build pipelines |

---

## License

This repository is currently private (`"private": true` in `package.json`) and does not include an open-source license. Add a license before distributing or accepting external contributions.

---

## Acknowledgements

Built with:

- [Next.js](https://nextjs.org)
- [React](https://react.dev)
- [TypeScript](https://www.typescriptlang.org)
- [Prisma](https://www.prisma.io)
- [Neon PostgreSQL](https://neon.tech)
- [NextAuth / Auth.js](https://authjs.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com)
- [Radix UI](https://www.radix-ui.com)
- [Lucide](https://lucide.dev)
- [Monaco Editor](https://microsoft.github.io/monaco-editor/)
- [react-markdown](https://github.com/remarkjs/react-markdown)
- [Cloudflare R2](https://developers.cloudflare.com/r2)
- [Resend](https://resend.com)
- [Upstash](https://upstash.com)
- [Vitest](https://vitest.dev)

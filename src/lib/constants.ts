/** Central application constants — deduped from triplicated literals and magic numbers. */

export const DEMO_USER_EMAIL = "demo@devstash.io" as const;

export const DASHBOARD_LIMITS = {
  pinnedItems: 6,
  recentItems: 10,
  recentCollections: 6,
  sidebarRecentCollections: 4,
  sidebarFavoriteCollections: 20,
  collectionTypeSample: 200,
} as const;

/** Max items rendered on a type-filtered `/items/[type]` page. */
export const ITEM_LIST_LIMIT = 50 as const;

export const UNKNOWN_TYPE_SORT_ORDER = 99 as const;

export const BCRYPT_ROUNDS = 12 as const;

/** Email verification (Resend) — single-use VerificationToken lifetime + resend cooldown. */
export const VERIFICATION_TOKEN_EXPIRY_HOURS = 24 as const;
export const VERIFICATION_RESEND_COOLDOWN_SECONDS = 60 as const;

/** Password reset — reuses the VerificationToken model (no new table). Shorter
 *  TTL than verification; identifier is namespaced so reset tokens never
 *  clobber verification tokens for the same email. */
export const PASSWORD_RESET_TOKEN_EXPIRY_HOURS = 1 as const;
export const PASSWORD_RESET_REQUEST_COOLDOWN_SECONDS = 60 as const;
export const PASSWORD_RESET_TOKEN_PREFIX = "password-reset:" as const;

/** Upstash rate limits for auth endpoints — sliding window (see `src/lib/rate-limit.ts`). */
export const RATE_LIMITS = {
  login: { maxRequests: 5, window: "15 m" },
  register: { maxRequests: 3, window: "1 h" },
  forgotPassword: { maxRequests: 3, window: "1 h" },
  resetPassword: { maxRequests: 5, window: "15 m" },
  resendVerification: { maxRequests: 3, window: "15 m" },
} as const;

export const GREETING_HOURS = {
  morningEnd: 12,
  afternoonEnd: 18,
} as const;

/** Canonical system-type order — matches seed order for sidebar sorting. */
export const SYSTEM_TYPE_ORDER = [
  "snippet",
  "prompt",
  "command",
  "note",
  "file",
  "image",
  "link",
] as const;

/** Item types that display a PRO badge when expanded. */
export const PRO_BADGE_ITEM_TYPES = new Set<string>(["file", "image"]);

/** Responsive breakpoint shared between JS and Tailwind `lg:` (1024px). */
export const DASHBOARD_BREAKPOINT_QUERY = "(min-width: 1024px)" as const;
export const DASHBOARD_BREAKPOINT_PX = 1024 as const;

/** Allowed item-type colors (hex) — validated before injecting into style to avoid DB-controlled CSS injection. */
export const ALLOWED_ITEM_COLORS = new Set<string>([
  "#3b82f6",
  "#8b5cf6",
  "#f97316",
  "#fde047",
  "#6b7280",
  "#ec4899",
  "#10b981",
]);

export function sanitizeColor(color: string | null | undefined): string | null {
  if (!color) return null;
  const normalized = color.toLowerCase().trim();
  // strict hex allowlist
  if (ALLOWED_ITEM_COLORS.has(normalized)) return normalized;
  // also allow 3/6 hex pattern as fallback validated shape
  if (/^#[0-9a-f]{6}$/.test(normalized)) return normalized;
  return null;
}

/** Time thresholds for timeAgo — all values used, no dead constants. */
export const TIME_THRESHOLDS = {
  secondMs: 1000,
  minuteSec: 60,
  hourMin: 60,
  dayHour: 24,
  weekDay: 7,
  monthWeeks: 5,
  monthDay: 30,
  yearDay: 365,
} as const;

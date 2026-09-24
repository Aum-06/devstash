import type { NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";

// Edge-compatible config: providers only, no adapter or DB access.
// Imported by `src/proxy.ts` (edge runtime) and extended in `src/auth.ts`.
export default {
  providers: [GitHub],
} satisfies NextAuthConfig;

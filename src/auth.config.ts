import type { NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";

// Edge-compatible config: providers only, no adapter or DB access.
// Imported by `src/proxy.ts` (edge runtime) and extended in `src/auth.ts`.
// The Credentials `authorize` here is a placeholder — the real bcrypt
// validation lives in `src/auth.ts` (Node runtime only).
export default {
  pages: {
    signIn: "/sign-in",
  },
  providers: [
    GitHub,
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: () => null,
    }),
  ],
} satisfies NextAuthConfig;

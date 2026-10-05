import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { isEmailVerificationEnabled } from "@/lib/verification";
import authConfig from "./auth.config";

/** Thrown when a password login hits an unverified email — surfaced as `result.error === code` with `redirect: false`. */
class UnverifiedEmailError extends CredentialsSignin {
  code = "UnverifiedEmail";
}

// Full server-side config: Prisma adapter + JWT strategy.
// `auth.config.ts` holds the edge-safe providers; this file adds DB access
// and replaces the Credentials placeholder with bcrypt validation.
// (Function-form providers like GitHub carry no `id` key, so the filter
// only drops the placeholder Credentials object.)
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  ...authConfig,
  providers: [
    ...authConfig.providers.filter(
      (provider) => !("id" in provider) || provider.id !== "credentials",
    ),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const email = credentials?.email;
        const password = credentials?.password;
        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: email.trim().toLowerCase() },
          select: { id: true, email: true, name: true, password: true, emailVerified: true },
        });
        // Same `null` for missing user and wrong password (no enumeration).
        if (!user?.password) {
          return null;
        }

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
          return null;
        }

        // Password accounts must click the Resend verification link first —
        // unless verification is disabled via EMAIL_VERIFICATION_ENABLED.
        // (OAuth-only accounts have no password and never hit this gate.)
        if (!user.emailVerified && isEmailVerificationEnabled()) {
          throw new UnverifiedEmailError();
        }

        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
});

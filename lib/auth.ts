import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { getAuthSecret } from "@/lib/env";

// User shape attached to the JWT / session
export type AuthUser = {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  role: "MEMBER" | "ADMIN";
};

export const authOptions: NextAuthOptions = {
  get secret() {
    // The secret MUST be resolved lazily (evaluated at request time, every
    // call). At module-evaluation time on Cloudflare the worker env has not
    // yet been copied into process.env, so a plain module-level string would
    // be undefined and NextAuth would throw MissingSecret → opaque 500 on
    // /api/auth/session.
    return getAuthSecret();
  },
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "شماره موبایل و رمز عبور",
      credentials: {
        phone: { label: "شماره موبایل", type: "text" },
        password: { label: "رمز عبور", type: "password" },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.phone || !credentials?.password) return null;

          const phone = credentials.phone.trim();
          const password = credentials.password;

          // 1. Find the user by phone
          const user = await prisma.user.findUnique({ where: { phone } });

          // 2. No user or no password set (legacy OTP-only account) → reject
          if (!user || !user.passwordHash) return null;

          // 3. Compare the hash (bcrypt for legacy rows, PBKDF2 for new)
          const valid = await verifyPassword(password, user.passwordHash);
          if (!valid) return null;

          // 4. Return the user object (phone is kept so the dashboard/profile
          // pages can resolve the logged-in user from the session alone)
          return {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role === "ADMIN" ? "ADMIN" : "MEMBER",
          };
        } catch (err) {
          // Never let a DB hiccup bubble out of authorize(): NextAuth would
          // surface it as an unhandled 500. Log and reject the sign-in instead.
          console.error(
            "[auth] authorize failed:",
            err instanceof Error ? err.message : err
          );
          return null;
        }
      },
    }),
  ],
  callbacks: {
    // Persist role and id into the JWT on sign-in. Guarded: a throw here
    // would escape NextAuth and surface as an HTML 500 on /api/auth/session.
    async jwt(params) {
      try {
        const { token, user } = params;
        if (user) {
          token.id = (user as AuthUser).id;
          token.role = (user as AuthUser).role;
          token.phone = (user as AuthUser).phone;
        }
        return token;
      } catch (err) {
        console.error(
          "[auth] jwt callback failed:",
          err instanceof Error ? err.message : err
        );
        return params.token;
      }
    },
    // Expose id and role on the session object (guarded the same way).
    async session(params) {
      try {
        const { session, token } = params;
        if (session.user) {
          session.user.id = token.id as string;
          session.user.role = token.role as "MEMBER" | "ADMIN";
          session.user.phone = token.phone as string;
        }
        return session;
      } catch (err) {
        console.error(
          "[auth] session callback failed:",
          err instanceof Error ? err.message : err
        );
        return params.session;
      }
    },
  },
};

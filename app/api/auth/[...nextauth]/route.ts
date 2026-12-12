// NextAuth runs on the Node.js runtime in local/dev and standard builds
import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

// NOTE: authOptions' `secret` getter resolves NEXTAUTH_SECRET lazily at request
// time via lib/env.ts (process.env → Cloudflare request context → build-time
// snapshot). NextAuth uses it for JWT signing/verification and for building
// absolute redirect/callback URLs (NEXTAUTH_URL is read the same way inside
// next-auth's own config resolution).
const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };

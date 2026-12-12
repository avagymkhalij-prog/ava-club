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

type RouteContext = { params: Promise<Record<string, string[]>> };

/**
 * Guard every NextAuth route (GET /api/auth/session, POST /api/auth/_log,
 * callbacks, …). Without this, any throw inside NextAuth's request handling
 * escapes as an unhandled exception and Next.js/OpenNext replaces the JSON
 * response with the HTML 500 error page — which the browser then chokes on
 * with `CLIENT_FETCH_ERROR: Unexpected token '<'`.
 */
async function guardedHandler(
  request: Request,
  context: RouteContext
): Promise<Response> {
  try {
    return (await handler(request, context)) as Response;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[nextauth] handler failed:", message);
    return Response.json(
      { error: "خطای سرور در سرویس احراز هویت.", detail: message },
      { status: 500 }
    );
  }
}

export {
  guardedHandler as GET,
  guardedHandler as POST,
  guardedHandler as OPTIONS,
};

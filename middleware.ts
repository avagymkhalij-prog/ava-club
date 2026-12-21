import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, getSessionCookieName, type SessionUser } from "@/lib/session";
import { getAdminNationalIds } from "@/lib/env";
import { normalizeNationalId } from "@/lib/national-id";

/**
 * Admin check shared with lib/admin-auth.ts — same two sources:
 * session role === "ADMIN" (DB row) or ADMIN_NATIONAL_IDS env allowlist.
 * The env allowlist is read lazily (lib/env.ts) so it resolves correctly on
 * the Cloudflare Pages runtime; middleware runs at the edge before the worker
 * populates process.env, hence the explicit getEnv fallback.
 */
function isAdmin(user: SessionUser | null): boolean {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  const nid = user.nationalId ? normalizeNationalId(user.nationalId) : "";
  return nid !== "" && getAdminNationalIds().includes(nid);
}

/**
 * Custom-session middleware (replaces next-auth getToken).
 * Verifies our HS256 JWT directly from the cookie — no DB, no network, fast.
 *
 * Rules:
 * - Protected pages only. /login and /register are DELIBERATELY NOT in the
 *   matcher: they are force-static pages, so excluding them lets Cloudflare
 *   serve their prerendered HTML directly from the edge cache with ZERO
 *   worker invocation, JWT verification or 307 redirect round-trips — header
 *   "ورود"/"ثبت‌نام" clicks open the form instantly. A signed-in user can
 *   still open the form; the API endpoints stay authoritative, so this is
 *   purely a performance trade in favour of instant navigation.
 * - Unauthenticated user on /dashboard or /admin → /login (clean, no params).
 * - Authenticated non-admin on /admin → /dashboard.
 */

const PROTECTED_PREFIXES = ["/dashboard", "/admin"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Try BOTH cookie names: login sets the name based on the request protocol
  // (__Secure-… on HTTPS, plain on http preview), and middleware env hints can
  // disagree with that — reading both guarantees a valid session is honored.
  const cookieValue =
    req.cookies.get("__Secure-ava-session")?.value ??
    req.cookies.get("ava-session")?.value;
  const user = await verifySessionToken(cookieValue);

  const isAuthenticated = !!user;
  const admin = isAdmin(user);

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));

  // 1. Unauthenticated users hitting protected pages → clean /login redirect.
  if (isProtected && !isAuthenticated) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = ""; // no callbackUrl → no nested params, no loop
    return NextResponse.redirect(url);
  }

  // 2. Only admins can enter /admin — send them to a clear Persian notice
  //    page (no-access flag) instead of a confusing /login loop.
  if (pathname.startsWith("/admin") && isAuthenticated && !admin) {
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "?admin=0";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};

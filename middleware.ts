import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, getSessionCookieName } from "@/lib/session";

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

  const cookieValue = req.cookies.get(getSessionCookieName())?.value;
  const user = await verifySessionToken(cookieValue);

  const isAuthenticated = !!user;
  const isAdmin = user?.role === "ADMIN";

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));

  // 1. Unauthenticated users hitting protected pages → clean /login redirect.
  if (isProtected && !isAuthenticated) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = ""; // no callbackUrl → no nested params, no loop
    return NextResponse.redirect(url);
  }

  // 2. Only ADMIN can enter /admin.
  if (pathname.startsWith("/admin") && isAuthenticated && !isAdmin) {
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};

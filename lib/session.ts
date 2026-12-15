/**
 * Lightweight custom session system (replaces NextAuth entirely).
 *
 * - JWT (HS256) signed with NEXTAUTH_SECRET via `jose`, stored in an
 *   HTTP-only cookie. Zero DB reads for verification → fast.
 * - Secrets are resolved LAZILY per request via lib/env.ts, because on
 *   Cloudflare Pages + OpenNext `process.env` is only populated inside
 *   request scope (module-evaluation-time reads are `undefined`).
 * - Compatible with middleware via the same verify helper.
 */
import { SignJWT, jwtVerify } from "jose";
import { getAuthSecret } from "@/lib/env";

export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export const SESSION_COOKIE_NAME = "ava-session";

export function getSessionCookieName(): string {
  const secure =
    process.env.NODE_ENV === "production" ||
    process.env.NEXTAUTH_URL?.startsWith("https://") ||
    process.env.CF_PAGES === "1";
  return secure ? "__Secure-ava-session" : SESSION_COOKIE_NAME;
}

export type SessionUser = {
  id: string;
  name: string | null;
  nationalId: string | null;
  email: string | null;
  phone: string | null;
  role: "MEMBER" | "ADMIN";
};

function getSigningKey(): Uint8Array {
  return new TextEncoder().encode(getAuthSecret());
}

/** Sign a session JWT for the given user. */
export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    user,
    sub: user.id,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSigningKey());
}

/**
 * Verify a session JWT. Returns the SessionUser or null — never throws.
 * Works on the Node runtime AND the edge middleware runtime.
 */
export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSigningKey());
    const user = (payload as { user?: SessionUser }).user;
    if (!user || typeof user.id !== "string" || !user.id) return null;
    return {
      id: user.id,
      name: user.name ?? null,
      nationalId: user.nationalId ?? null,
      email: user.email ?? null,
      phone: user.phone ?? null,
      role: user.role === "ADMIN" ? "ADMIN" : "MEMBER",
    };
  } catch {
    return null;
  }
}

/** Read + verify the session from a Request's Cookie header (route handlers). */
export async function getSessionFromRequest(
  req: Request
): Promise<SessionUser | null> {
  const cookieHeader = req.headers.get("cookie") ?? "";
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => {
      const name = getSessionCookieName();
      return c.startsWith(`${name}=`);
    });
  if (!match) return null;
  const value = match.slice(getSessionCookieName().length + 1);
  return verifySessionToken(decodeURIComponent(value));
}

/** Session cookie options shared by login/register/logout routes. */
export function sessionCookieOptions() {
  const secure = getSessionCookieName().startsWith("__Secure-");
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}

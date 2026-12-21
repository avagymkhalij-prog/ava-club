/**
 * Lightweight custom session system (replaces NextAuth entirely).
 *
 * - JWT (HS256) signed with NEXTAUTH_SECRET via the standard Web Crypto API
 *   (`crypto.subtle`) — ZERO npm dependencies, so the Cloudflare Pages
 *   Functions bundle never has to resolve `jose` (ESM-only, breaks Pages
 *   bundling with "Module not found: Can't resolve 'jose'").
 *   Wire format is standard HS256 JWT, so tokens signed by the old `jose`
 *   implementation remain valid.
 * - Secrets are resolved LAZILY per request via lib/env.ts, because on
 *   Cloudflare Pages + OpenNext `process.env` is only populated inside
 *   request scope (module-evaluation-time reads are `undefined`).
 * - Compatible with middleware via the same verify helper.
 */
import { getAuthSecret } from "@/lib/env";

export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export const SESSION_COOKIE_NAME = "ava-session";

/**
 * Session cookie name — depends on whether the login response is served over
 * HTTPS. Browsers REJECT a `Secure`-only cookie named `__Secure-…` over plain
 * HTTP, which historically broke login on http preview/dev URLs.
 * Resolution order:
 *   1. explicit request protocol (login route calls this with request.url)
 *   2. CF_PAGES / NODE_ENV / NEXTAUTH_URL static hints
 *   3. default: non-Secure name (safe for local/preview)
 */
export function getSessionCookieName(requestProtocol?: string): string {
  if (requestProtocol) {
    return requestProtocol === "https:" || requestProtocol === "wss:"
      ? "__Secure-ava-session"
      : SESSION_COOKIE_NAME;
  }
  const secure =
    process.env.CF_PAGES === "1" ||
    process.env.NODE_ENV === "production" ||
    process.env.NEXTAUTH_URL?.startsWith("https://");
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

// ---- Web Crypto (crypto.subtle) HS256 JWT helpers — no dependencies ----

function base64UrlEncode(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

let subtleCache: SubtleCrypto | undefined;

function subtle(): SubtleCrypto {
  if (subtleCache) return subtleCache;
  // Works in Workers/Pages Functions, browsers and Node 15+ (globalThis.crypto).
  const c = globalThis.crypto;
  if (!c?.subtle) {
    throw new Error("Web Crypto (crypto.subtle) is not available in this runtime");
  }
  subtleCache = c.subtle;
  return subtleCache;
}

let hmacKeyCache: { secret: string; key: CryptoKey } | undefined;

async function getHmacKey(): Promise<CryptoKey> {
  const secret = getAuthSecret();
  if (hmacKeyCache && hmacKeyCache.secret === secret) return hmacKeyCache.key;
  const key = await subtle().importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
  hmacKeyCache = { secret, key };
  return key;
}

async function hmacSign(data: string): Promise<string> {
  const sig = await subtle().sign(
    "HMAC",
    await getHmacKey(),
    new TextEncoder().encode(data)
  );
  return base64UrlEncode(new Uint8Array(sig));
}

async function hmacVerify(data: string, signature: string): Promise<boolean> {
  const expected = base64UrlDecode(signature);
  return subtle().verify(
    "HMAC",
    await getHmacKey(),
    expected,
    new TextEncoder().encode(data)
  );
}

/** Sign a session JWT for the given user (standard HS256 compact JWT). */
export async function signSessionToken(user: SessionUser): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(
    new TextEncoder().encode(JSON.stringify({ alg: "HS256", typ: "JWT" }))
  );
  const payload = base64UrlEncode(
    new TextEncoder().encode(
      JSON.stringify({
        user,
        sub: user.id,
        iat: now,
        exp: now + SESSION_MAX_AGE,
      })
    )
  );
  const signature = await hmacSign(`${header}.${payload}`);
  return `${header}.${payload}.${signature}`;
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
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;

    // Signature check (constant-time-ish via crypto.subtle.verify).
    const valid = await hmacVerify(`${header}.${payload}`, signature);
    if (!valid) return null;

    // Header must be HS256 JWT.
    const headerJson = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(header))
    ) as { alg?: string; typ?: string };
    if (headerJson.alg !== "HS256") return null;

    // Expiry check.
    const claims = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(payload))
    ) as {
      user?: SessionUser;
      sub?: string;
      exp?: number;
    };
    if (typeof claims.exp === "number" && claims.exp * 1000 < Date.now()) {
      return null;
    }

    const user = claims.user;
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
  const pairs = new Map<string, string>();
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    pairs.set(part.slice(0, idx).trim(), part.slice(idx + 1).trim());
  }
  // Read BOTH cookie names (Secure + non-Secure) so the session resolves
  // regardless of which protocol the login response was served over.
  const value =
    pairs.get("__Secure-ava-session") ?? pairs.get(SESSION_COOKIE_NAME) ?? null;
  if (!value) return null;
  return verifySessionToken(decodeURIComponent(value));
}

/** Session cookie options shared by login/register/logout routes. */
export function sessionCookieOptions(requestProtocol?: string) {
  const secure = getSessionCookieName(requestProtocol).startsWith("__Secure-");
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}

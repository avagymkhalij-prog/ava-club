import { getAuthSecret } from "@/lib/env";

const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days, matches lib/auth.ts

/**
 * Encode the auth secret for `jose` sign/verify.
 *
 * CRITICAL: this must read the secret *lazily* (inside the request handler),
 * never at module scope. On Cloudflare Pages + OpenNext, `process.env` is only
 * populated from the worker `env` bindings after the first request enters
 * request scope, so a module-level constant would be `undefined` in
 * production and NextAuth would throw `MissingSecret` → opaque 500 on
 * `/api/auth/session` (the browser then reports
 * "JSON.parse: unexpected character" because the response is an error page).
 */
export function getSecret(): Uint8Array {
  return new TextEncoder().encode(getAuthSecret());
}

export { SESSION_MAX_AGE };

/** Name of the NextAuth v4 JWT session cookie (non-secure variant, matching lib/auth.ts defaults). */
export const SESSION_COOKIE_NAME = "next-auth.session-token";

/** Secure (__Secure-) cookie name — used when the site is served over HTTPS. */
export function getSessionCookieName(): string {
  const secure =
    process.env.NODE_ENV === "production" ||
    process.env.NEXTAUTH_URL?.startsWith("https://") ||
    process.env.CF_PAGES === "1";
  return secure ? "__Secure-next-auth.session-token" : SESSION_COOKIE_NAME;
}

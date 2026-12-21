/**
 * Server-side session helpers for Server Components / Server Actions.
 * Replaces next-auth's getServerSession with our custom JWT session.
 */
import { cookies } from "next/headers";
import {
  verifySessionToken,
  SESSION_COOKIE_NAME,
  type SessionUser,
} from "@/lib/session";

/**
 * Returns the logged-in user from the signed session cookie, or null.
 * Never throws — a missing/invalid/expired cookie is just "not logged in".
 */
export async function getSession(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    // Try both cookie names: login picks the name from the serving protocol
    // (__Secure-… on HTTPS, plain on http preview) — read both to be safe.
    const raw =
      cookieStore.get("__Secure-ava-session")?.value ??
      cookieStore.get(SESSION_COOKIE_NAME)?.value ??
      null;
    return await verifySessionToken(raw);
  } catch {
    return null;
  }
}

/** Throw-safe variant that returns null instead of redirecting. */
export async function requireSession(): Promise<SessionUser | null> {
  return getSession();
}

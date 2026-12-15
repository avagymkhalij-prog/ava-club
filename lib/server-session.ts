/**
 * Server-side session helpers for Server Components / Server Actions.
 * Replaces next-auth's getServerSession with our custom JWT session.
 */
import { cookies } from "next/headers";
import { verifySessionToken, type SessionUser } from "@/lib/session";

/**
 * Returns the logged-in user from the signed session cookie, or null.
 * Never throws — a missing/invalid/expired cookie is just "not logged in".
 */
export async function getSession(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get("ava-session")?.value ?? null;
    // Also try the __Secure- name (production HTTPS) as a fallback.
    const secureRaw =
      raw ?? cookieStore.get("__Secure-ava-session")?.value ?? null;
    return await verifySessionToken(secureRaw);
  } catch {
    return null;
  }
}

/** Throw-safe variant that returns null instead of redirecting. */
export async function requireSession(): Promise<SessionUser | null> {
  return getSession();
}

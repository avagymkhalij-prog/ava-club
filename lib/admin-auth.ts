/**
 * Central admin-access check, used by /admin layout, pages and server actions.
 *
 * A user is an admin when EITHER:
 *  - their session role is ADMIN (User.role = "ADMIN" row in D1 — seeded
 *    legacy admin), OR
 *  - their normalized nationalId is listed in the ADMIN_NATIONAL_IDS env
 *    variable (comma-separated کد ملی allowlist) — set in the Cloudflare
 *    Pages dashboard; read lazily via lib/env.ts so it resolves inside the
 *    Pages request scope without any module-eval-time process.env reads.
 *
 * Never throws — any failure degrades to "not admin".
 */
import { getSession } from "@/lib/server-session";
import { getAdminNationalIds } from "@/lib/env";
import { normalizeNationalId } from "@/lib/national-id";
import type { SessionUser } from "@/lib/session";

export async function isAdminUser(
  user: SessionUser | null
): Promise<boolean> {
  if (!user) return false;
  if (user.role === "ADMIN") return true;

  const allowlist = getAdminNationalIds();
  if (allowlist.length === 0) return false;

  const nid = user.nationalId
    ? normalizeNationalId(user.nationalId)
    : "";
  return nid !== "" && allowlist.includes(nid);
}

/**
 * Convenience wrapper: returns the session when the user passes the admin
 * check, otherwise null. Server actions return a Persian JSON error on null.
 */
export async function getAdminSession(): Promise<SessionUser | null> {
  const session = await getSession();
  return (await isAdminUser(session)) ? session : null;
}

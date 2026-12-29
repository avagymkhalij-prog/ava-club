import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import {
  signSessionToken,
  getSessionCookieName,
  sessionCookieOptions,
  type SessionUser,
} from "@/lib/session";
import { normalizeNationalId, isValidNationalId } from "@/lib/national-id";
import { getAdminAccessCode } from "@/lib/env";

/**
 * Constant-time comparison of two ASCII strings (Web Crypto HMAC digest —
 * same primitive the session cookie uses, so no extra dependency).
 */
async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const va = new Uint8Array(da);
  const vb = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
}

/**
 * Secret admin-code login: a 10-digit code typed into the same National ID
 * field mints an ADMIN session. Disabled entirely when ADMIN_ACCESS_CODE is
 * unset — the code value itself NEVER reaches the client bundle.
 */
async function tryAdminCodeLogin(
  code: string,
  requestUrl: string
): Promise<Response | null> {
  const expected = (await getAdminAccessCode())?.trim();
  if (!expected || !/^\d{10}$/.test(code)) return null;
  if (!(await timingSafeEqual(code, expected))) return null;

  const sessionUser: SessionUser = {
    id: "admin-access-code",
    name: "مدیر باشگاه آوا",
    nationalId: null,
    email: null,
    phone: null,
    role: "ADMIN",
  };
  const token = await signSessionToken(sessionUser);
  const res = NextResponse.json(
    { ok: true as const, redirect: "/admin" },
    { status: 200 }
  );
  // NOTE: a freshly-created NextResponse has an empty `res.url`, so
  // `new URL(res.url)` used to throw "Invalid URL" here → opaque 500 on every
  // admin-code login. Use the incoming request URL instead (same as the
  // normal member-login path below).
  const protocol = new URL(requestUrl).protocol;
  res.cookies.set(
    getSessionCookieName(protocol),
    token,
    sessionCookieOptions(protocol)
  );
  return res;
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(error: string, status: number, detail?: string) {
  return NextResponse.json(
    detail ? { ok: false, error, detail } : { ok: false, error },
    { status }
  );
}

export async function POST(req: Request): Promise<Response> {
  // ---- 1. Parse + validate body (no DB involved) -------------------------
  let body: { nationalId?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonError("درخواست نامعتبر است.", 400);
  }

  const nationalId =
    typeof body.nationalId === "string"
      ? normalizeNationalId(body.nationalId)
      : "";

  if (!isValidNationalId(nationalId)) {
    return jsonError("کد ملی باید بین ۵ تا ۱۵ رقم باشد.", 400);
  }

  // ---- 1b. Secret admin access code (same field, checked FIRST) ----------
  const adminRes = await tryAdminCodeLogin(nationalId, req.url);
  if (adminRes) return adminRes;

  // ---- 2. DB lookup — failure stage reported precisely -------------------
  try {
    const prisma = await getPrisma();

    const user = await prisma.user.findUnique({
      where: { nationalId },
      select: {
        id: true,
        name: true,
        nationalId: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    if (!user) {
      return jsonError(
        "کاربری با این کد ملی یافت نشد، لطفاً ابتدا ثبت‌نام کنید",
        404
      );
    }

    const sessionUser: SessionUser = {
      id: user.id,
      name: user.name,
      nationalId: user.nationalId,
      email: user.email,
      phone: user.phone,
      role: user.role === "ADMIN" ? "ADMIN" : "MEMBER",
    };
    const token = await signSessionToken(sessionUser);

    // Cookie Secure/name must match the SERVING protocol — the new
    // `__Secure-` name is rejected by browsers over plain http (preview URLs).
    const protocol = new URL(req.url).protocol;
    const res = NextResponse.json(
      { ok: true, user, redirect: user.role === "ADMIN" ? "/admin" : "/dashboard" },
      { status: 200 }
    );
    res.cookies.set(
      getSessionCookieName(protocol),
      token,
      sessionCookieOptions(protocol)
    );
    return res;
  } catch (err) {
    console.error("[login] failed:", err);
    return jsonError(
      "خطا در ورود. لطفاً دوباره تلاش کنید.",
      500,
      `DB_READ: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

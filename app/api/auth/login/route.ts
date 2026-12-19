import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import {
  signSessionToken,
  getSessionCookieName,
  sessionCookieOptions,
  type SessionUser,
} from "@/lib/session";
import { normalizeNationalId, isValidNationalId } from "@/lib/national-id";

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
    const res = NextResponse.json({ ok: true, user }, { status: 200 });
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

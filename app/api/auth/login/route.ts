import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import {
  signSessionToken,
  getSessionCookieName,
  sessionCookieOptions,
} from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Normalize Persian/Arabic digits (۰-۹ / ٠-٩) to English 0-9 and trim. */
function normalizeNationalId(raw: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  let out = "";
  for (const ch of raw.trim()) {
    const pIdx = persian.indexOf(ch);
    const aIdx = arabic.indexOf(ch);
    if (pIdx !== -1) out += String(pIdx);
    else if (aIdx !== -1) out += String(aIdx);
    else out += ch;
  }
  return out.trim();
}

function jsonError(
  error: string,
  status: number,
  detail?: string
): NextResponse {
  return NextResponse.json(
    detail ? { ok: false, error, detail } : { ok: false, error },
    { status }
  );
}

export async function POST(req: Request): Promise<NextResponse> {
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

  if (!/^\d{5,15}$/.test(nationalId)) {
    return jsonError("کد ملی باید بین ۵ تا ۱۵ رقم باشد.", 400);
  }

  // ---- 2. DB lookup — failure stage reported precisely -------------------
  let prisma;
  try {
    prisma = await getPrisma();
  } catch (err) {
    console.error("[login] prisma init failed:", err);
    return jsonError(
      "اتصال به دیتابیس برقرار نشد. لطفاً دوباره تلاش کنید.",
      500,
      `DB_CONNECT: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  try {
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

    let token: string;
    try {
      token = await signSessionToken({
        id: user.id,
        name: user.name,
        nationalId: user.nationalId,
        email: user.email,
        phone: user.phone,
        role: user.role === "ADMIN" ? "ADMIN" : "MEMBER",
      });
    } catch (signErr) {
      console.error("[login] session signing failed:", signErr);
      return jsonError(
        "خطا در ایجاد نشست. لطفاً دوباره تلاش کنید.",
        500,
        `SESSION_SIGN: ${signErr instanceof Error ? signErr.message : String(signErr)
        }`
      );
    }

    const res = NextResponse.json({ ok: true, user }, { status: 200 });
    res.cookies.set(getSessionCookieName(), token, sessionCookieOptions());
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

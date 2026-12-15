import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  signSessionToken,
  getSessionCookieName,
  sessionCookieOptions,
  SESSION_MAX_AGE,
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

export async function POST(req: Request): Promise<NextResponse> {
  try {
    let body: { name?: unknown; nationalId?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: "درخواست نامعتبر است." },
        { status: 400 }
      );
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const nationalId =
      typeof body.nationalId === "string"
        ? normalizeNationalId(body.nationalId)
        : "";

    if (name.length < 2) {
      return NextResponse.json(
        { ok: false, error: "نام و نام خانوادگی باید حداقل ۲ حرف باشد." },
        { status: 400 }
      );
    }
    if (!/^\d{5,15}$/.test(nationalId)) {
      return NextResponse.json(
        { ok: false, error: "کد ملی باید بین ۵ تا ۱۵ رقم باشد." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { nationalId },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        {
          ok: false,
          error: "این کد ملی قبلاً ثبت شده است، لطفاً از بخش ورود وارد شوید",
        },
        { status: 409 }
      );
    }

    const user = await prisma.user.create({
      data: { name, nationalId, role: "MEMBER" },
      select: {
        id: true,
        name: true,
        nationalId: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    const token = await signSessionToken({
      id: user.id,
      name: user.name,
      nationalId: user.nationalId,
      email: user.email,
      phone: user.phone,
      role: user.role === "ADMIN" ? "ADMIN" : "MEMBER",
    });

    const res = NextResponse.json({ ok: true, user }, { status: 201 });
    res.cookies.set(getSessionCookieName(), token, {
      ...sessionCookieOptions(),
      maxAge: SESSION_MAX_AGE,
    });
    return res;
  } catch (err) {
    console.error("[register] failed:", err);
    return NextResponse.json(
      {
        ok: false,
        error: "خطا در ثبت‌نام. لطفاً دوباره تلاش کنید.",
        detail: err instanceof Error ? err.message : undefined,
      },
      { status: 500 }
    );
  }
}

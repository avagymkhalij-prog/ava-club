import { NextResponse } from "next/server";
import { SignJWT } from "jose";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getSecret,
  SESSION_MAX_AGE,
  getSessionCookieName,
} from "@/lib/session-secret";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const loginSchema = z.object({
  nationalId: z.string().min(1),
});

/** Normalize Persian/Arabic digits (۰-۹ / ٠-٩) to English 0-9 and trim. */
function normalizeNationalId(raw: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  const trimmed = raw.trim();
  let out = "";
  for (const ch of trimmed) {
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
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "کد ملی الزامی است." }, { status: 400 });
    }

    const nationalId = normalizeNationalId(parsed.data.nationalId);

    if (!/^\d{5,15}$/.test(nationalId)) {
      return NextResponse.json(
        { error: "کد ملی باید بین ۵ تا ۱۵ رقم باشد." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { nationalId } });

    if (!user) {
      return NextResponse.json(
        {
          error: "کاربری با این کد ملی یافت نشد، لطفاً ابتدا ثبت‌نام کنید",
        },
        { status: 404 }
      );
    }

    const secret = getSecret();
    const token = await new SignJWT({
      id: user.id,
      name: user.name,
      nationalId: user.nationalId,
      email: user.email,
      phone: user.phone,
      role: user.role,
      sub: user.id,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime(`${SESSION_MAX_AGE}s`)
      .sign(secret);

    const cookieName = getSessionCookieName();
    const secureCookie = cookieName.startsWith("__Secure-");

    const res = NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          nationalId: user.nationalId,
          email: user.email,
          phone: user.phone,
          role: user.role,
        },
        message: "ورود با موفقیت انجام شد.",
      },
      { status: 200 }
    );
    res.cookies.set({
      name: cookieName,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: secureCookie,
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
    return res;
  } catch (err) {
    console.error("[login] failed:", err);
    return NextResponse.json(
      {
        error: "خطا در ورود. لطفاً دوباره تلاش کنید.",
        detail: err instanceof Error ? err.message : undefined,
      },
      { status: 500 }
    );
  }
}

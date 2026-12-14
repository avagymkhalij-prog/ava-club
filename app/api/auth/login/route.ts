import { NextResponse } from "next/server";
import { SignJWT } from "jose";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { getSecret, SESSION_MAX_AGE, getSessionCookieName } from "@/lib/session-secret";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const loginSchema = z.object({
  phone: z.string().trim().min(1),
  password: z.string().min(1),
});

/** Normalize Persian/Arabic digits to English and strip everything non-digit. */
function normalizePhone(raw: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  let out = "";
  for (const ch of raw) {
    const pIdx = persian.indexOf(ch);
    const aIdx = arabic.indexOf(ch);
    if (pIdx !== -1) out += String(pIdx);
    else if (aIdx !== -1) out += String(aIdx);
    else if (ch >= "0" && ch <= "9") out += ch;
  }
  return out;
}

export async function POST(req: Request) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "درخواست نامعتبر است." },
        { status: 400 }
      );
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "شماره موبایل و رمز عبور الزامی است." },
        { status: 400 }
      );
    }

    const phone = normalizePhone(parsed.data.phone);
    const password = parsed.data.password;

    if (!/^09\d{9}$/.test(phone)) {
      return NextResponse.json(
        { error: "شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد." },
        { status: 400 }
      );
    }
    if (password.length < 1) {
      return NextResponse.json(
        { error: "رمز عبور الزامی است." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { phone } });

    // Generic message — do not reveal whether the account exists.
    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "شماره موبایل یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "شماره موبایل یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    const secret = getSecret();
    const token = await new SignJWT({
      id: user.id,
      name: user.name,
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

import { NextResponse } from "next/server";
import { SignJWT } from "jose";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { getSecret, SESSION_MAX_AGE, getSessionCookieName } from "@/lib/session-secret";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const registerSchema = z.object({
  name: z.string().trim().min(1),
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

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "لطفاً همه فیلدها را تکمیل کنید." },
        { status: 400 }
      );
    }

    const name = parsed.data.name.trim();
    const phone = normalizePhone(parsed.data.phone);
    const password = parsed.data.password;

    if (name.length < 2) {
      return NextResponse.json(
        { error: "نام و نام خانوادگی باید حداقل ۲ حرف باشد." },
        { status: 400 }
      );
    }
    if (!/^09\d{9}$/.test(phone)) {
      return NextResponse.json(
        { error: "شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "رمز عبور باید حداقل ۶ کاراکتر باشد." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) {
      return NextResponse.json(
        { error: "این شماره موبایل قبلاً ثبت شده است. وارد شوید." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: { name, phone, passwordHash, role: "MEMBER" },
      select: { id: true, name: true, email: true, phone: true, role: true },
    });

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
        user,
        message: "ثبت‌نام با موفقیت انجام شد.",
      },
      { status: 201 }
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
    console.error("[register] failed:", err);
    return NextResponse.json(
      {
        error: "خطا در ثبت‌نام. لطفاً دوباره تلاش کنید.",
        detail: err instanceof Error ? err.message : undefined,
      },
      { status: 500 }
    );
  }
}

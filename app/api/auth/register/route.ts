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

const registerSchema = z.object({
  name: z.string().trim().min(1),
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

async function signSessionToken(payload: Record<string, unknown>, sub: string) {
  const secret = getSecret();
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secret);
}

function setSessionCookie(res: NextResponse, token: string): NextResponse {
  const cookieName = getSessionCookieName();
  const secureCookie = cookieName.startsWith("__Secure-");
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
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "نام و نام خانوادگی و کد ملی الزامی است." },
        { status: 400 }
      );
    }

    const name = parsed.data.name.trim();
    const nationalId = normalizeNationalId(parsed.data.nationalId);

    if (name.length < 2) {
      return NextResponse.json(
        { error: "نام و نام خانوادگی باید حداقل ۲ حرف باشد." },
        { status: 400 }
      );
    }
    if (!/^\d{5,15}$/.test(nationalId)) {
      return NextResponse.json(
        { error: "کد ملی باید بین ۵ تا ۱۵ رقم باشد." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { nationalId } });
    if (existing) {
      return NextResponse.json(
        {
          error:
            "این کد ملی قبلاً ثبت شده است، لطفاً از بخش ورود وارد شوید",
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

    const token = await signSessionToken(
      {
        id: user.id,
        name: user.name,
        nationalId: user.nationalId,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      user.id
    );

    const res = NextResponse.json(
      { user, message: "ثبت‌نام با موفقیت انجام شد." },
      { status: 201 }
    );
    return setSessionCookie(res, token);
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

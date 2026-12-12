import { SignJWT } from "jose";
import { verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { getSecret, SESSION_MAX_AGE } from "@/lib/session-secret";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PHONE_REGEX = /^09\d{9}$/;

function normalizePhone(raw: string): string {
  return (raw ?? "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/\D/g, "");
}

function sessionCookie(token: string): string {
  // Same name NextAuth itself will read back (secure variant on HTTPS),
  // otherwise middleware/getServerSession would look for a different cookie
  // than the one we just set and the session would never resolve.
  const secure =
    process.env.NODE_ENV === "production" ||
    process.env.NEXTAUTH_URL?.startsWith("https://") ||
    process.env.CF_PAGES === "1";
  const name = secure ? "__Secure-next-auth.session-token" : "next-auth.session-token";
  return [
    `${name}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    secure ? "Secure" : "",
    `Max-Age=${SESSION_MAX_AGE}`,
  ]
    .filter(Boolean)
    .join("; ");
}

/**
 * POST /api/auth/login
 * Body: { phone, password }
 * Issues the HTTP-only session cookie in the same response.
 */
export async function POST(request: Request) {
  let body: { phone?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }

  const phone = normalizePhone(body.phone ?? "");
  const password = body.password ?? "";

  if (!PHONE_REGEX.test(phone)) {
    return Response.json(
      { error: "شماره موبایل معتبر نیست. (مثال: ۰۹۱۲۳۴۵۶۷۸۹)" },
      { status: 400 }
    );
  }
  if (!password) {
    return Response.json({ error: "رمز عبور را وارد کنید." }, { status: 400 });
  }

  try {
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user || !user.passwordHash) {
      return Response.json(
        { error: "شماره موبایل یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return Response.json(
        { error: "شماره موبایل یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    const token = await new SignJWT({
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role === "ADMIN" ? "ADMIN" : "MEMBER",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setSubject(user.id)
      .setExpirationTime(`${SESSION_MAX_AGE}s`)
      .sign(getSecret());

    const response = Response.json(
      {
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          role: user.role,
        },
        message: "خوش آمدید! در حال انتقال...",
      },
      { status: 200 }
    );
    response.headers.append("Set-Cookie", sessionCookie(token));
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[api/auth/login] failed:", message);
    return Response.json(
      {
        error: "خطا در ورود. اگر مشکل ادامه داشت با پشتیبانی تماس بگیرید.",
        detail: message,
      },
      { status: 500 }
    );
  }
}

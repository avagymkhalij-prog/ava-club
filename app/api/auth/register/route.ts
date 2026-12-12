import { SignJWT } from "jose";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { getSecret, SESSION_MAX_AGE } from "@/lib/session-secret";

export const dynamic = "force-dynamic";
// Force the edge/Workers-compatible path: everything here (Web Crypto PBKDF2,
// jose) runs fine in the Cloudflare workerd runtime.
export const runtime = "nodejs";

const PHONE_REGEX = /^09\d{9}$/;

function normalizePhone(raw: string): string {
  return (raw ?? "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/\D/g, "");
}

function sessionCookie(token: string): string {
  // Same cookie name NextAuth itself will read back — the __Secure- variant
  // on HTTPS, otherwise middleware/getServerSession looks for a different
  // cookie than the one just set and the session never resolves.
  const secure =
    process.env.NODE_ENV === "production" ||
    process.env.CF_PAGES === "1" ||
    (process.env.NEXTAUTH_URL ?? "").startsWith("https://");
  const name = secure
    ? "__Secure-next-auth.session-token"
    : "next-auth.session-token";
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
 * POST /api/auth/register
 * Body: { name, phone, password }
 *
 * Registers the athlete, issues the HTTP-only NextAuth-compatible session
 * cookie in the SAME response (no second round-trip), and returns JSON.
 * Every failure path returns a clear Persian message + proper status code
 * instead of crashing the worker.
 */
export async function POST(request: Request): Promise<Response> {
  // Top-level guard: NOTHING in this handler may escape as an unhandled
  // exception — OpenNext would replace the response with the HTML 500 error
  // page and the client would see "Unexpected token '<'" instead of a message.
  try {
    return await handleRegisterRequest(request);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[api/auth/register] unhandled failure:", message);
    return Response.json(
      {
        error: "خطای غیرمنتظره در سرور. لطفاً دوباره تلاش کنید.",
        detail: message,
      },
      { status: 500 }
    );
  }
}

async function handleRegisterRequest(request: Request): Promise<Response> {
  let body: { name?: string; phone?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "درخواست نامعتبر است." },
      { status: 400 }
    );
  }

  const name = (body.name ?? "").trim();
  const phone = normalizePhone(body.phone ?? "");
  const password = body.password ?? "";

  if (name.length < 3) {
    return Response.json(
      { error: "نام و نام خانوادگی باید حداقل ۳ حرف باشد." },
      { status: 400 }
    );
  }
  if (!PHONE_REGEX.test(phone)) {
    return Response.json(
      { error: "شماره موبایل معتبر نیست. (مثال: ۰۹۱۲۳۴۵۶۷۸۹)" },
      { status: 400 }
    );
  }
  if (password.length < 6) {
    return Response.json(
      { error: "رمز عبور باید حداقل ۶ کاراکتر باشد." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) {
      return Response.json(
        { error: "این شماره موبایل قبلاً ثبت‌نام کرده است. وارد شوید." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, phone, passwordHash, role: "MEMBER" },
      select: { id: true, name: true, phone: true, role: true },
    });

    // Issue the session cookie in this same response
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
        user: { id: user.id, name: user.name, phone: user.phone, role: user.role },
        message: "ثبت‌نام با موفقیت انجام شد! خوش آمدید.",
      },
      { status: 201 }
    );
    response.headers.append(
      "Set-Cookie",
      sessionCookie(token)
    );
    return response;
  } catch (error) {
    // Surface Prisma/D1 failures (missing table, column mismatch, unique
    // constraint) as a clear JSON error instead of an opaque 500 crash.
    const message = error instanceof Error ? error.message : String(error);
    console.error("[api/auth/register] failed:", message);
    return Response.json(
      {
        error:
          "خطا در ثبت‌نام. اگر مشکل ادامه داشت با پشتیبانی تماس بگیرید.",
        detail: message,
      },
      { status: 500 }
    );
  }
}

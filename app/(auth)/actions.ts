"use server";

// Password-based registration & login for athletes (no SMS OTP).
// Registration: fullName + phone + password → creates the User row and
// logs the user in immediately (HTTP-only NextAuth session cookie).
// Login: phone + password against the stored PBKDF2/bcrypt hash.
//
// NextAuth v4's server-side signIn export only accepts request/response
// pairs, so the session cookie is set directly with next-auth/jwt encode +
// cookies().set — this works in both local Node.js and the Cloudflare
// Workers/Pages runtime (where next-auth's route handler sets it the same way).
import { SignJWT } from "jose";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import {
  getSecret,
  getSessionCookieName,
  SESSION_MAX_AGE,
} from "@/lib/session-secret";

const PHONE_REGEX = /^09\d{9}$/;

function normalizePhone(raw: string): string {
  // Convert Persian digits and strip non-digits
  return (raw ?? "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/\D/g, "");
}

/** Register: fullName + phone + password. Returns Persian errors on failure. */
export async function registerUser(input: {
  name: string;
  phone: string;
  password: string;
}): Promise<{ success: true } | { success: false; error: string }> {
  try {
    return await doRegister(input);
  } catch (err) {
    // Absolute last resort: even validation code throwing must not surface an
    // unhandled Server Action exception to the browser.
    console.error(
      "[registerUser] unexpected error:",
      err instanceof Error ? (err.stack ?? err.message) : err
    );
    return {
      success: false,
      error: "خطای غیرمنتظره در سرور. لطفاً دوباره تلاش کنید.",
    };
  }
}

async function doRegister(input: {
  name: string;
  phone: string;
  password: string;
}): Promise<{ success: true } | { success: false; error: string }> {
  const name = (input.name ?? "").trim();
  const phone = normalizePhone(input.phone ?? "");
  const password = input.password ?? "";

  if (name.length < 3) {
    return { success: false, error: "نام و نام خانوادگی باید حداقل ۳ حرف باشد." };
  }
  if (!PHONE_REGEX.test(phone)) {
    return { success: false, error: "شماره موبایل معتبر نیست. (مثال: ۰۹۱۲۳۴۵۶۷۸۹)" };
  }
  if (password.length < 6) {
    return { success: false, error: "رمز عبور باید حداقل ۶ کاراکتر باشد." };
  }

  try {
    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) {
      return {
        success: false,
        error: "این شماره موبایل قبلاً ثبت‌نام کرده است. وارد شوید.",
      };
    }

    const passwordHash = await hashPassword(password);
    await prisma.user.create({
      data: { name, phone, passwordHash, role: "MEMBER" },
    });
  } catch (err) {
    // Never let a Server Action exception escape: Next.js would replace the
    // response with an opaque "Server Components render" error digest in
    // production. Log the real cause server-side, return a structured Persian
    // message the client can toast.
    console.error(
      "[registerUser] failed:",
      err instanceof Error ? (err.stack ?? err.message) : err
    );
    const msg = err instanceof Error ? err.message : String(err);
    if (/unique/i.test(msg) || /UNIQUE constraint/i.test(msg)) {
      return {
        success: false,
        error: "این شماره موبایل قبلاً ثبت‌نام کرده است. وارد شوید.",
      };
    }
    if (/D1 binding|binding/i.test(msg)) {
      return {
        success: false,
        error: "خطای اتصال به پایگاه داده سرور. با پشتیبانی تماس بگیرید.",
      };
    }
    return {
      success: false,
      error: "ثبت‌نام انجام نشد. لطفاً دوباره تلاش کنید؛ اگر مشکل ادامه داشت با پشتیبانی تماس بگیرید.",
    };
  }

  return { success: true };
}

/** Login: phone + password. Returns Persian errors on failure. */
export async function loginUser(input: {
  phone: string;
  password: string;
}): Promise<{ success: true } | { success: false; error: string }> {
  const phone = normalizePhone(input.phone ?? "");
  const password = input.password ?? "";

  if (!PHONE_REGEX.test(phone)) {
    return { success: false, error: "شماره موبایل معتبر نیست. (مثال: ۰۹۱۲۳۴۵۶۷۸۹)" };
  }
  if (!password) {
    return { success: false, error: "رمز عبور را وارد کنید." };
  }

  try {
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user || !user.passwordHash) {
      return { success: false, error: "شماره موبایل یا رمز عبور اشتباه است." };
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return { success: false, error: "شماره موبایل یا رمز عبور اشتباه است." };
    }
  } catch (err) {
    console.error(
      "[loginUser] failed:",
      err instanceof Error ? (err.stack ?? err.message) : err
    );
    return {
      success: false,
      error: "ورود انجام نشد. لطفاً دوباره تلاش کنید؛ اگر مشکل ادامه داشت با پشتیبانی تماس بگیرید.",
    };
  }

  return { success: true };
}

/**
 * Issue the HTTP-only NextAuth-compatible JWT session cookie directly.
 * Called by the client after registerUser/loginUser succeed.
 *
 * Fully guarded: any failure (missing secret, cookie mutation outside a
 * request scope, …) returns a structured Persian error instead of throwing
 * an unhandled Server Action exception.
 */
export async function createSession(user: {
  id: string;
  name: string;
  phone: string;
  role: string;
}): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const token = await new SignJWT({
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role === "ADMIN" ? "ADMIN" : "MEMBER",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setSubject(user.id) // NextAuth getToken expects a sub claim
      .setExpirationTime(`${SESSION_MAX_AGE}s`)
      .sign(getSecret());

    const { cookies } = await import("next/headers");
    const cookieStore = cookies();
    cookieStore.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      // Match NextAuth's own behaviour: Secure on HTTPS (production/CF Pages).
      secure:
        process.env.NODE_ENV === "production" ||
        process.env.CF_PAGES === "1" ||
        (process.env.NEXTAUTH_URL ?? "").startsWith("https://"),
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });

    return { success: true as const };
  } catch (err) {
    console.error(
      "[createSession] failed:",
      err instanceof Error ? (err.stack ?? err.message) : err
    );
    return {
      success: false,
      error: "ورود انجام نشد (ایجاد نشست ناموفق بود). لطفاً دوباره تلاش کنید.",
    };
  }
}

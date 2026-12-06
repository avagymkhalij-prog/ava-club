"use server";

// Password-based registration & login for athletes (no SMS OTP).
// Registration: fullName + phone + password → creates the User row and
// logs the user in immediately (HTTP-only NextAuth session cookie).
// Login: phone + password against the stored bcrypt hash.
//
// NextAuth v4's server-side signIn export only accepts request/response
// pairs, so the session cookie is set directly with next-auth/jwt encode +
// cookies().set — this works in both local Node.js and the Cloudflare
// Workers/Pages runtime (where next-auth's route handler sets it the same way).
import { SignJWT } from "jose";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

const PHONE_REGEX = /^09\d{9}$/;
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days, matches lib/auth.ts

function getSecret(): Uint8Array {
  const secret =
    process.env.NEXTAUTH_SECRET ??
    process.env.AUTH_SECRET ??
    "ava-club-development-secret-change-me";
  return new TextEncoder().encode(secret);
}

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
    // Surface the real reason (missing table, schema drift, D1 binding…) as a
    // user-visible Persian message instead of crashing into a network error.
    console.error("[registerUser] DB error:", err instanceof Error ? err.message : err);
    const msg = err instanceof Error ? err.message : "";
    if (/unique/i.test(msg) || /UNIQUE constraint/i.test(msg)) {
      return {
        success: false,
        error: "این شماره موبایل قبلاً ثبت‌نام کرده است. وارد شوید.",
      };
    }
    return {
      success: false,
      error: "ثبت‌نام انجام نشد: خطای پایگاه داده. لطفاً بعداً تلاش کنید.",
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
    console.error("[loginUser] DB error:", err instanceof Error ? err.message : err);
    return {
      success: false,
      error: "ورود انجام نشد: خطای پایگاه داده. لطفاً بعداً تلاش کنید.",
    };
  }

  return { success: true };
}

/**
 * Issue the HTTP-only NextAuth-compatible JWT session cookie directly.
 * Called by the client after registerUser/loginUser succeed.
 */
export async function createSession(user: {
  id: string;
  name: string;
  phone: string;
  role: string;
}) {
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
  cookieStore.set("next-auth.session-token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  return { success: true as const };
}

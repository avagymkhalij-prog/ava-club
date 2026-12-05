"use server";

// Server actions for the unified phone-OTP login / registration flow.
// NOTE: the actual NextAuth signIn("credentials") call must happen in the
// CLIENT component (next-auth/react signIn) — the server export of signIn in
// NextAuth v4 only accepts request/response pairs, so it can't be used inside
// a "use server" action. sendOtp below does the server-side work (validation,
// code generation, storage); AuthForm.tsx performs the sign-in itself.
import { prisma } from "@/lib/prisma";

const PHONE_REGEX = /^09\d{9}$/;
const OTP_TTL_MS = 2 * 60 * 1000; // 2 minutes

/**
 * Mock SMS sender — replace with a real provider (Kavenegar, SMS.ir, ...)
 * when the panel is connected. For now, we just log to the server console.
 */
function mockSendSms(phone: string, code: string) {
  console.log(`[MOCK SMS] کد تایید برای ${phone}: ${code}`);
}

/** Step 1: validate the phone, generate a 5-digit code, store it and "send" it. */
export async function sendOtp(phone: string) {
  const normalized = (phone ?? "").trim();

  if (!PHONE_REGEX.test(normalized)) {
    return { success: false as const, error: "شماره موبایل معتبر نیست. (۰۹xxxxxxxxx)" };
  }

  const code = Math.floor(10000 + Math.random() * 90000).toString();

  await prisma.otpToken.create({
    data: {
      phone: normalized,
      code,
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    },
  });

  mockSendSms(normalized, code);

  return { success: true as const };
}

/**
 * Step 2 helper: make sure a valid, non-expired OTP exists for this phone+code
 * pair BEFORE the client triggers signIn("credentials"). Keeps Persian error
 * messaging centralized on the server.
 */
export async function checkOtp(phone: string, code: string) {
  const normalizedPhone = (phone ?? "").trim();
  const normalizedCode = (code ?? "").trim();

  if (!PHONE_REGEX.test(normalizedPhone) || !/^\d{5}$/.test(normalizedCode)) {
    return { success: false as const, error: "شماره یا کد وارد شده معتبر نیست." };
  }

  const token = await prisma.otpToken.findFirst({
    where: {
      phone: normalizedPhone,
      code: normalizedCode,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!token) {
    return { success: false as const, error: "کد وارد شده اشتباه یا منقضی شده است." };
  }

  return { success: true as const };
}

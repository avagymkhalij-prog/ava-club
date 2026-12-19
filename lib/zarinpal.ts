/**
 * Zarinpal v4 helpers + shared payment utilities.
 *
 * Env (Cloudflare Pages dashboard, read lazily via lib/env.ts so they resolve
 * inside the Pages request scope):
 *   ZARINPAL_MERCHANT_ID — merchant UUID from zarinpal.com (empty = gateway off)
 *   ZARINPAL_SANDBOX     — "true" to use the sandbox API / StartPay URLs
 *
 * Production: https://payment.zarinpal.com/api/v4/payment/{request,verify}.json
 *             https://payment.zarinpal.com/StartPay/{authority}
 * Sandbox:    https://sandbox.zarinpal.com/... (same paths)
 */
import { getEnv, getBuildTimeEnv } from "@/lib/env";
import { monthLabel as monthKeyToLabel, currentJalaliMonthKey } from "@/lib/persian-month";

export type ZarinpalEnv = {
  merchantId: string;
  sandbox: boolean;
};

export function getZarinpalEnv(): ZarinpalEnv {
  const merchantId =
    getEnv("ZARINPAL_MERCHANT_ID") ?? getBuildTimeEnv("ZARINPAL_MERCHANT_ID") ?? "";
  const sandboxRaw =
    getEnv("ZARINPAL_SANDBOX") ?? getBuildTimeEnv("ZARINPAL_SANDBOX") ?? "";
  return {
    merchantId: merchantId.trim(),
    sandbox: sandboxRaw === "true" || sandboxRaw === "1",
  };
}

const FA_MONTHS = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
];

/** "1404-09" → "آذر 1404" (label stored on Payment.monthLabel). */
export function monthLabelFromKey(key: string): string {
  const [year, month] = key.split("-");
  const m = Number(month ?? "1") || 1;
  return `${FA_MONTHS[(m - 1) % 12] ?? ""} ${year ?? ""}`;
}

export function currentMonthKeyAndLabel(): { key: string; label: string } {
  const key = currentJalaliMonthKey();
  return { key, label: monthLabelFromKey(key) };
}

export function labelFromMonthKey(key: string): string {
  try {
    return monthKeyToLabel(key);
  } catch {
    return monthLabelFromKey(key);
  }
}

type RequestResult =
  | { ok: true; authority: string; startPayUrl: string }
  | { ok: false; error: string };

/**
 * Call Zarinpal request.json and build the StartPay URL.
 * Never throws — network/API errors are returned as { ok: false }.
 */
export async function zarinpalRequest(opts: {
  merchantId: string;
  sandbox: boolean;
  amount: number; // Toman
  callbackUrl: string;
  description: string;
  email?: string | null;
  phone?: string | null;
}): Promise<RequestResult> {
  const base = opts.sandbox
    ? "https://sandbox.zarinpal.com"
    : "https://payment.zarinpal.com";

  let body: string;
  try {
    const res = await fetch(`${base}/api/v4/payment/request.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        merchant_id: opts.merchantId,
        amount: opts.amount, // Toman per Zarinpal v4
        currency: "IRT",
        description: opts.description,
        callback_url: opts.callbackUrl,
        metadata: {
          ...(opts.email ? { email: opts.email } : {}),
          ...(opts.phone ? { phone: opts.phone } : {}),
        },
      }),
    });
    body = await res.text();
  } catch (e) {
    return {
      ok: false,
      error: `خطا در ارتباط با درگاه پرداخت: ${e instanceof Error ? e.message : "network"}`,
    };
  }

  let data: { data?: { authority?: string; code?: number; message?: string } } | null = null;
  try {
    data = JSON.parse(body);
  } catch {
    return { ok: false, error: "پاسخ نامعتبر از درگاه پرداخت." };
  }

  const authority = data?.data?.authority;
  const code = data?.data?.code;
  if (code !== 100 || !authority) {
    return {
      ok: false,
      error: `درگاه پرداخت درخواست را نپذیرفت (کد ${code ?? "؟"}).`,
    };
  }

  return {
    ok: true,
    authority,
    startPayUrl: `${base}/StartPay/${authority}`,
  };
}

type VerifyResult =
  | { ok: true; refId: string; amount: number }
  | { ok: false; error: string };

/**
 * Call Zarinpal verify.json. code 100 = verified, 101 = already verified
 * (treat both as paid — idempotent).
 */
export async function zarinpalVerify(opts: {
  merchantId: string;
  sandbox: boolean;
  amount: number;
  authority: string;
}): Promise<VerifyResult> {
  const base = opts.sandbox
    ? "https://sandbox.zarinpal.com"
    : "https://payment.zarinpal.com";

  let body: string;
  try {
    const res = await fetch(`${base}/api/v4/payment/verify.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        merchant_id: opts.merchantId,
        amount: opts.amount,
        authority: opts.authority,
      }),
    });
    body = await res.text();
  } catch (e) {
    return {
      ok: false,
      error: `خطا در تأیید پرداخت: ${e instanceof Error ? e.message : "network"}`,
    };
  }

  let data: {
    data?: { code?: number; ref_id?: number | string; message?: string };
  } | null = null;
  try {
    data = JSON.parse(body);
  } catch {
    return { ok: false, error: "پاسخ نامعتبر از درگاه پرداخت." };
  }

  const code = data?.data?.code;
  const refId = String(data?.data?.ref_id ?? "");
  if ((code === 100 || code === 101) && refId) {
    return { ok: true, refId, amount: opts.amount };
  }
  return {
    ok: false,
    error: `تأیید پرداخت ناموفق بود (کد ${code ?? "؟"}).`,
  };
}

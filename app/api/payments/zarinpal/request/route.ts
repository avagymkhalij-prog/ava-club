import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest } from "@/lib/session";
import { getAuthUrl } from "@/lib/env";
import {
  getZarinpalEnv,
  currentMonthKeyAndLabel,
  zarinpalRequest,
} from "@/lib/zarinpal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Monthly tuition amount in Toman (single source of truth for now). */
const MONTHLY_TUITION_TOMAN = 900_000;

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, { status });
}

/**
 * POST /api/payments/zarinpal/request
 * Creates a PENDING payment and returns the Zarinpal StartPay URL.
 * Strict duplicate protection: any PAID payment for this user+month (either
 * method) → HTTP 409, no second charge.
 */
export async function POST(req: Request): Promise<Response> {
  // ---- 1. Authenticated athlete session ---------------------------------
  const user = await getSessionFromRequest(req);
  if (!user?.id) {
    return json({ ok: false, error: "برای پرداخت شهریه ابتدا وارد حساب خود شوید." }, 401);
  }
  const userId = user.id;

  // ---- 2. Month key/label for this payment ------------------------------
  const { key: month, label: monthLabel } = currentMonthKeyAndLabel();

  // ---- 3. STRICT duplicate-payment prevention ---------------------------
  try {
    const paid = await prisma.payment.findFirst({
      where: { userId, month, status: "PAID" },
      select: { id: true, refId: true },
    });
    if (paid) {
      return json(
        {
          ok: false,
          error: "شهریه این ماه قبلاً با موفقیت پرداخت شده است.",
          alreadyPaid: true,
        },
        409
      );
    }
  } catch {
    return json(
      { ok: false, error: "خطا در بررسی سابقه پرداخت. لطفاً دوباره تلاش کنید." },
      503
    );
  }

  // ---- 4. Gateway configured? -------------------------------------------
  const { merchantId, sandbox } = getZarinpalEnv();
  if (!merchantId) {
    return json(
      {
        ok: false,
        error:
          "درگاه پرداخت آنلاین هنوز فعال نشده است؛ لطفاً از ثبت رسید استفاده کنید یا بعداً تلاش کنید.",
        gatewayOff: true,
      },
      503
    );
  }

  // ---- 5. Create/refresh the PENDING payment row ------------------------
  let paymentId: string;
  try {
    const existing = await prisma.payment.findUnique({
      where: { userId_plan_month: { userId, plan: "MONTHLY", month } },
    });
    if (existing && existing.status === "PAID") {
      // Re-check inside the transaction window (race with receipt approval).
      return json(
        {
          ok: false,
          error: "شهریه این ماه قبلاً با موفقیت پرداخت شده است.",
          alreadyPaid: true,
        },
        409
      );
    }
    if (existing) {
      await prisma.payment.update({
        where: { id: existing.id },
        data: {
          amount: MONTHLY_TUITION_TOMAN,
          method: "ZARINPAL",
          status: "PENDING",
          monthLabel,
          refId: null,
          authority: null,
          description: `شهریه ماهانه ${monthLabel} — باشگاه آوا`,
          paidAt: null,
        },
      });
      paymentId = existing.id;
    } else {
      const created = await prisma.payment.create({
        data: {
          userId,
          amount: MONTHLY_TUITION_TOMAN,
          plan: "MONTHLY",
          month,
          monthLabel,
          method: "ZARINPAL",
          status: "PENDING",
          description: `شهریه ماهانه ${monthLabel} — باشگاه آوا`,
        },
      });
      paymentId = created.id;
    }
  } catch {
    return json(
      { ok: false, error: "خطا در ثبت پرداخت. لطفاً دوباره تلاش کنید." },
      503
    );
  }

  // ---- 6. Ask Zarinpal for an authority ---------------------------------
  const origin = await getAuthUrl();
  const result = await zarinpalRequest({
    merchantId,
    sandbox,
    amount: MONTHLY_TUITION_TOMAN,
    callbackUrl: `${origin}/api/payments/zarinpal/verify`,
    description: `شهریه ماهانه ${monthLabel} — باشگاه آوا`,
    email: user.email ?? null,
    phone: user.phone ?? null,
  });

  if (!result.ok) {
    // Mark the attempt FAILED so the admin tracker shows it, then surface
    // a clean Persian JSON error (never a raw HTML 500).
    try {
      await prisma.payment.update({
        where: { id: paymentId },
        data: { status: "FAILED", description: `خطای درگاه: ${result.error}` },
      });
    } catch {
      // best-effort — the JSON error below is what matters to the user
    }
    return json({ ok: false, error: result.error }, 502);
  }

  // ---- 7. Save authority (unique) and hand back the StartPay URL --------
  try {
    await prisma.payment.update({
      where: { id: paymentId },
      data: { authority: result.authority, status: "PENDING" },
    });
  } catch {
    return json(
      { ok: false, error: "خطا در ثبت شناسه پرداخت. لطفاً دوباره تلاش کنید." },
      503
    );
  }

  return json({ ok: true, paymentUrl: result.startPayUrl, authority: result.authority });
}

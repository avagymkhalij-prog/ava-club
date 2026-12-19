import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getZarinpalEnv, zarinpalVerify, labelFromMonthKey } from "@/lib/zarinpal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/payments/zarinpal/verify?Authority=...&Status=OK|NOK
 * Zarinpal callback. Always ends with a redirect to /dashboard/payment-result
 * carrying the outcome in query params — never a raw HTML error page.
 */
export async function GET(req: Request): Promise<Response> {
  const origin = new URL(req.url).origin;
  const resultUrl = (params: Record<string, string>) => {
    const url = new URL("/dashboard/payment-result", origin);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    return NextResponse.redirect(url);
  };

  const url = new URL(req.url);
  const authority = url.searchParams.get("Authority") ?? "";
  const status = (url.searchParams.get("Status") ?? "").toUpperCase();

  if (!authority) {
    return resultUrl({ ok: "0", message: "شناسه پرداخت یافت نشد." });
  }

  // ---- 1. Load the PENDING payment by authority -------------------------
  let payment: Awaited<ReturnType<typeof prisma.payment.findUnique>> = null;
  try {
    payment = await prisma.payment.findUnique({ where: { authority } });
  } catch {
    return resultUrl({ ok: "0", message: "خطا در دسترسی به پایگاه داده." });
  }

  if (!payment) {
    return resultUrl({ ok: "0", message: "پرداختی با این شناسه پیدا نشد." });
  }

  // ---- 2. Idempotency: already PAID → do not double-process -------------
  if (payment.status === "PAID") {
    return resultUrl({
      ok: "1",
      refId: payment.refId ?? "",
      amount: String(payment.amount),
      month: payment.monthLabel ?? labelFromMonthKey(payment.month ?? ""),
    });
  }

  // ---- 3. User cancelled / gateway reported failure ---------------------
  if (status !== "OK") {
    try {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
    } catch {
      // still redirect with failure — record update is best-effort
    }
    return resultUrl({ ok: "0", message: "پرداخت توسط شما لغو شد یا ناموفق بود." });
  }

  // ---- 4. Verify against Zarinpal ---------------------------------------
  const { merchantId, sandbox } = getZarinpalEnv();
  if (!merchantId) {
    return resultUrl({
      ok: "0",
      message: "درگاه پرداخت پیکربندی نشده است؛ با مدیر باشگاه تماس بگیرید.",
    });
  }

  const verified = await zarinpalVerify({
    merchantId,
    sandbox,
    amount: payment.amount,
    authority,
  });

  if (!verified.ok) {
    try {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
    } catch {
      // best-effort
    }
    return resultUrl({ ok: "0", message: verified.error });
  }

  // ---- 5. Mark PAID with refId + paidAt ---------------------------------
  try {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "PAID",
        refId: verified.refId,
        paidAt: new Date(),
        method: "ZARINPAL",
      },
    });
  } catch {
    return resultUrl({
      ok: "1",
      refId: verified.refId,
      amount: String(payment.amount),
      month: payment.monthLabel ?? labelFromMonthKey(payment.month ?? ""),
      warn: "1",
    });
  }

  return resultUrl({
    ok: "1",
    refId: verified.refId,
    amount: String(payment.amount),
    month: payment.monthLabel ?? labelFromMonthKey(payment.month ?? ""),
  });
}

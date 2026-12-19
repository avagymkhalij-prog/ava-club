"use client";

// Turquoise "پرداخت آنلاین شهریه (زرین‌پال)" button with loading state.
// POSTs to /api/payments/zarinpal/request and, on success, navigates the
// browser to the Zarinpal StartPay URL. All failures come back as Persian
// JSON (409 duplicate / 503 gateway-off / 502 gateway error) and are shown
// as toasts — never a raw HTML error page.
import { useState } from "react";
import { toast } from "sonner";
import { CreditCard, Loader2 } from "lucide-react";

export default function OnlinePaymentButton() {
  const [pending, setPending] = useState(false);

  async function startPayment() {
    if (pending) return; // double-click guard
    setPending(true);
    try {
      const res = await fetch("/api/payments/zarinpal/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const text = await res.text();
      let data: { ok?: boolean; paymentUrl?: string; error?: string } | null = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null; // HTML error page or empty body — never crash
      }

      if (res.ok && data?.ok && data.paymentUrl) {
        // Full navigation to Zarinpal StartPay.
        window.location.href = data.paymentUrl;
        return;
      }
      toast.error(data?.error ?? "خطا در شروع پرداخت. لطفاً دوباره تلاش کنید.");
    } catch {
      toast.error("خطای شبکه. لطفاً اتصال اینترنت را بررسی کنید.");
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={startPayment}
      disabled={pending}
      className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-turquoise px-6 text-base font-bold text-navy-900 shadow-soft transition hover:bg-turquoise-light active:scale-[0.99] disabled:opacity-60"
    >
      {pending ? (
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
      ) : (
        <CreditCard className="h-5 w-5" aria-hidden />
      )}
      {pending ? "در حال اتصال به درگاه..." : "پرداخت آنلاین شهریه (زرین‌پال)"}
    </button>
  );
}

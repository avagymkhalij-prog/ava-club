"use client";

// Quick confirm / pending toggle for one payment row on /admin.
// Calls the existing verifyPayment server action (admin-scoped) and refreshes.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Clock, Loader2 } from "lucide-react";
import { verifyPayment } from "./actions";

export default function PaymentStatusToggle({
  paymentId,
  approved,
}: {
  paymentId: string;
  approved: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      const result = await verifyPayment(paymentId, !approved);
      if (result?.success) {
        toast.success(approledMessage(approved));
        startTransition(() => router.refresh());
      } else {
        toast.error(result?.error ?? "خطا در تغییر وضعیت پرداخت.");
      }
    } catch {
      toast.error("خطای شبکه. لطفاً دوباره تلاش کنید.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      title={approved ? "بازگشت به در انتظار تأیید" : "تأیید پرداخت"}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition disabled:opacity-60 ${
        approved
          ? "border border-turquoise/40 text-turquoise-light hover:bg-turquoise/10"
          : "bg-turquoise text-navy-900 hover:bg-turquoise-light"
      }`}
    >
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
      ) : approved ? (
        <Clock className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <Check className="h-3.5 w-3.5" aria-hidden />
      )}
      {busy ? "..." : approved ? "در انتظار" : "تأیید"}
    </button>
  );
}

function approledMessage(wasApproved: boolean) {
  return wasApproved ? "پرداخت به حالت در انتظار بازگشت." : "پرداخت تأیید شد.";
}

"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, Loader2, X } from "lucide-react";

type VerifyFn = (
  paymentId: string,
  approve: boolean
) => Promise<{ success: boolean; error?: string }>;

export default function VerifyPaymentButton({
  paymentId,
  onVerify,
}: {
  paymentId: string;
  onVerify: VerifyFn;
}) {
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);

  function run(kind: "approve" | "reject") {
    setBusy(kind);
    startTransition(async () => {
      const res = await onVerify(paymentId, kind === "approve");
      if (!res.success) {
        toast.error(res.error ?? "خطا در به‌روزرسانی پرداخت");
      } else {
        toast.success(
          kind === "approve"
            ? "پرداخت تأیید شد."
            : "رسید رد شد و به حالت پرداخت‌نشده بازگشت."
        );
      }
      setBusy(null);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => run("approve")}
        className="inline-flex items-center gap-1 rounded-full bg-turquoise px-4 py-2 text-xs font-bold text-navy-900 transition hover:bg-turquoise-light disabled:opacity-60"
      >
        {busy === "approve" && pending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
        ) : (
          <Check className="h-3.5 w-3.5" aria-hidden />
        )}
        تأیید
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => run("reject")}
        className="inline-flex items-center gap-1 rounded-full border border-crimson/50 px-4 py-2 text-xs font-bold text-crimson-light transition hover:bg-crimson/15 disabled:opacity-60"
      >
        {busy === "reject" && pending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
        ) : (
          <X className="h-3.5 w-3.5" aria-hidden />
        )}
        رد
      </button>
    </div>
  );
}

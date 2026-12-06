"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { submitPaymentReceipt } from "./actions";

export default function PaymentReceiptForm({
  disabled,
  currentRefId,
}: {
  disabled: boolean;
  currentRefId: string | null;
}) {
  const [refId, setRefId] = useState("");
  const [pending, startTransition] = useTransition();

  if (disabled) {
    return (
      <p className="flex items-center gap-2 rounded-2xl bg-turquoise/10 p-4 text-sm font-medium text-turquoise-light">
        ✓ شهریه این ماه پرداخت شده است. نیازی به ثبت رسید نیست.
      </p>
    );
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = refId.trim();
    if (!value) {
      toast.error("کد رسید را وارد کنید.");
      return;
    }
    startTransition(async () => {
      const result = await submitPaymentReceipt(value);
      if (result.success) {
        toast.success(result.message ?? "رسید شما ثبت شد.");
        setRefId("");
      } else {
        toast.error(result.error ?? "خطا در ثبت رسید.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
      <input
        type="text"
        value={refId}
        onChange={(e) => setRefId(e.target.value)}
        placeholder={
          currentRefId
            ? `رسید ثبت‌شده: ${currentRefId}`
            : "کد یا شماره رسید پرداخت (مثلاً 10234)"
        }
        className="h-11 flex-1 rounded-full border border-navy bg-navy-900 px-5 text-sm text-cream placeholder:text-plum/50 focus:border-turquoise focus:outline-none"
        dir="ltr"
      />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-turquoise px-6 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light disabled:opacity-60"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {pending ? "در حال ثبت..." : "ثبت رسید"}
      </button>
    </form>
  );
}

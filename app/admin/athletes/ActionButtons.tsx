"use client";

// Approve / reject buttons with loading spinner + Persian toasts.
// Receives the server actions DIRECTLY (not wrapped in inline arrow
// functions — those are not serializable across the RSC boundary and
// crashed this page with a 500 on Cloudflare).
import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

type Result = { success: boolean; message?: string; error?: string };

export function ActionButtons({
  paymentId,
  bookingId,
  approve,
  reject,
}: {
  paymentId?: string;
  bookingId?: string;
  approve: (id: string) => Promise<Result>;
  reject: (id: string) => Promise<Result>;
}) {
  const [pending, startTransition] = useTransition();
  const id = paymentId ?? bookingId ?? "";

  const run = (fn: (id: string) => Promise<Result>, successDefault: string) =>
    startTransition(async () => {
      const result = await fn(id);
      if (result?.success) toast.success(result.message ?? successDefault);
      else toast.error(result?.error ?? "خطا در انجام عملیات.");
    });

  const btn =
    "min-h-12 rounded-2xl px-5 py-3 text-sm font-bold transition disabled:opacity-50";

  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(approve, "با موفقیت تأیید شد.")}
        className={`${btn} bg-turquoise text-navy-900 hover:bg-turquoise-light`}
      >
        {pending && <Loader2 className="me-1 inline h-4 w-4 animate-spin" aria-hidden />}
        تأیید
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => run(reject, "رد شد.")}
        className={`${btn} bg-crimson text-cream hover:bg-crimson-light`}
      >
        رد
      </button>
    </div>
  );
}

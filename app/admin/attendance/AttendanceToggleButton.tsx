"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Check, Loader2, X } from "lucide-react";

type RecordFn = (
  userId: string,
  month: string,
  present: boolean
) => Promise<{ success: boolean; error?: string }>;

export default function AttendanceToggleButton({
  userId,
  month,
  present,
  onToggle,
}: {
  userId: string;
  month: string;
  present: boolean;
  onToggle: RecordFn;
}) {
  const [pending, startTransition] = useTransition();

  function toggle(nextPresent: boolean) {
    startTransition(async () => {
      const res = await onToggle(userId, month, nextPresent);
      if (!res.success) {
        toast.error(res.error ?? "خطا در ثبت حضور");
      } else {
        toast.success(nextPresent ? "حضور ثبت شد." : "غیبت ثبت شد.");
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={pending || present}
        onClick={() => toggle(true)}
        className="inline-flex items-center gap-1 rounded-full bg-turquoise px-4 py-2 text-xs font-bold text-navy-900 transition hover:bg-turquoise-light disabled:opacity-40"
      >
        {pending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
        ) : (
          <Check className="h-3.5 w-3.5" aria-hidden />
        )}
        حاضر
      </button>
      <button
        type="button"
        disabled={pending || !present}
        onClick={() => toggle(false)}
        className="inline-flex items-center gap-1 rounded-full border border-crimson/50 px-4 py-2 text-xs font-bold text-crimson-light transition hover:bg-crimson/15 disabled:opacity-40"
      >
        <X className="h-3.5 w-3.5" aria-hidden />
        غایب
      </button>
    </div>
  );
}

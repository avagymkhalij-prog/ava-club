"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, X } from "lucide-react";

/**
 * "لغو رزرو" button for one booking card on /dashboard.
 * DELETEs /api/bookings { bookingId } — the endpoint is scoped to the
 * logged-in user, so an athlete can only ever cancel their own booking.
 * Always parses the response as text→JSON so an HTML error page can never
 * crash the client.
 */
export default function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [pending, startTransition] = useTransition();

  async function handleCancel() {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      const text = await res.text();
      let data: { ok?: boolean; error?: string; message?: string } | null = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }

      if (!res.ok) {
        toast.error(data?.error ?? "خطا در لغو رزرو.");
        return;
      }

      toast.success(data?.message ?? "رزرو لغو شد.");
      startTransition(() => router.refresh());
    } catch {
      toast.error("خطای شبکه. لطفاً دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCancel}
      disabled={loading || pending}
      className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-crimson/40 text-sm font-bold text-crimson-light transition hover:bg-crimson/10 disabled:opacity-60"
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
      لغو رزرو
    </button>
  );
}

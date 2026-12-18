"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/providers";
import { toast } from "sonner";
import { Loader2, CalendarCheck } from "lucide-react";

/**
 * "رزرو کلاس و ثبت‌نام" button for one session card on /classes/[slug].
 * - Not logged in → redirect to /login?callbackUrl=/classes/<slug> so the
 *   athlete comes straight back here after signing in.
 * - Logged in → POST /api/bookings { classId } then go to the dashboard.
 */
export default function BookSessionButton({
  classId,
  slug,
}: {
  classId: string;
  slug: string | null;
}) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [loading, setLoading] = useState(false);

  const backTo = slug ? `/classes/${slug}` : "/classes";

  async function handleBook() {
    if (status === "loading") return;

    if (!session?.user) {
      // Hand off to login with the class context preserved: after the
      // National-ID auth the athlete is sent straight back to this class page
      // via callbackUrl, where the same button completes the booking.
      router.push(`/login?callbackUrl=${encodeURIComponent(backTo)}`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId }),
      });
      // Always parse text→JSON so an HTML error page can never crash the UI.
      const text = await res.text();
      let data: { error?: string; message?: string } | null = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }

      if (!res.ok) {
        toast.error(data?.error ?? "خطا در رزرو کلاس");
        return;
      }

      toast.success(data?.message ?? "رزرو با موفقیت ثبت شد.");
      // Land on the کلاس‌های من tab of the dashboard.
      router.push("/dashboard?tab=classes");
      router.refresh();
    } catch {
      toast.error("خطای شبکه. لطفاً دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleBook}
      disabled={loading || status === "loading"}
      className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-turquoise text-sm font-bold text-navy-900 transition hover:bg-turquoise-light disabled:opacity-60"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <CalendarCheck className="h-4 w-4" />
      )}
      رزرو کلاس و ثبت‌نام
    </button>
  );
}

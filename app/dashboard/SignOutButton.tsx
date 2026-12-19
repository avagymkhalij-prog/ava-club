"use client";

import { useState } from "react";
import { toast } from "sonner";
import { LogOut } from "lucide-react";

/**
 * "خروج" quick action on the dashboard.
 * DELETE /api/auth/session clears the signed HTTP-only cookie server-side;
 * then the athlete is sent back to the homepage.
 */
export default function SignOutButton({ className = "" }: { className?: string }) {
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    if (loading) return;
    setLoading(true);
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
      toast.success("با موفقیت خارج شدید.");
      // Hard navigation guarantees the signed-out state everywhere (RSC cache
      // cannot keep showing the dashboard).
      window.location.assign("/");
    } catch {
      toast.error("خطا در خروج. لطفاً دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      className={
        className ||
        "inline-flex items-center justify-center gap-2 rounded-full border border-crimson/40 px-6 py-3 text-sm font-bold text-crimson-light transition hover:bg-crimson/10 disabled:opacity-60"
      }
    >
      <LogOut className="h-4 w-4" aria-hidden />
      {loading ? "در حال خروج..." : "خروج"}
    </button>
  );
}

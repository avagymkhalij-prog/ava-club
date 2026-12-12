"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { toast } from "sonner";
import {
  Phone,
  KeyRound,
  User as UserIcon,
  ArrowRight,
  Loader2,
  LogIn,
  UserPlus,
} from "lucide-react";
// Session cookie is issued directly by /api/auth/login and /api/auth/register
// in the same response — no follow-up fetch, no server-action error opacity.
import { registerUser, createSession } from "@/app/(auth)/actions";

type Tab = "login" | "register";

const inputClass =
  "w-full rounded-lg border border-navy-800 bg-navy-800 px-4 py-2.5 text-sm text-cream outline-none transition focus:border-turquoise focus:ring-2 focus:ring-turquoise/30";

function AuthFormInner({ initialTab = "login" }: { initialTab?: Tab }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Where to send the athlete after a successful sign-in. Only allow
  // same-origin, relative paths so an attacker can't craft a redirect.
  const callbackUrl = searchParams.get("callbackUrl");
  const destination =
    callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
      ? callbackUrl
      : null;
  const [tab, setTab] = useState<Tab>(initialTab);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const PHONE_REGEX = /^09\d{9}$/;

  function normalize(p: string) {
    return p
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/\D/g, "");
  }

  // ---------- Login ----------
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const normalized = normalize(phone);

    if (!PHONE_REGEX.test(normalized)) {
      toast.error("شماره موبایل معتبر نیست. (مثال: ۰۹۱۲۳۴۵۶۷۸۹)");
      return;
    }
    if (!password) {
      toast.error("رمز عبور را وارد کنید.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalized, password }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        // Real server error message (validation, wrong password, DB failure)
        toast.error(data?.error ?? "خطا در ورود.");
        return;
      }

      toast.success(data?.message ?? "خوش آمدید!");
      router.push(
        destination ??
          (data.user?.role === "ADMIN" ? "/admin" : "/dashboard")
      );
      router.refresh();
    } catch {
      // Only when fetch itself failed (network/DNS/offline)
      toast.error("خطای شبکه. لطفاً دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  }

  // ---------- Register ----------
  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    const normalized = normalize(phone);

    if (name.trim().length < 3) {
      toast.error("نام و نام خانوادگی باید حداقل ۳ حرف باشد.");
      return;
    }
    if (!PHONE_REGEX.test(normalized)) {
      toast.error("شماره موبایل معتبر نیست. (مثال: ۰۹۱۲۳۴۵۶۷۸۹)");
      return;
    }
    if (password.length < 6) {
      toast.error("رمز عبور باید حداقل ۶ کاراکتر باشد.");
      return;
    }

    setLoading(true);
    try {
      const res = await registerUser({
        name: name.trim(),
        phone: normalized,
        password,
      });
      if (!res.success) {
        toast.error(res.error);
        return;
      }

      // Fetch the newly created user and log in immediately
      const userRes = await fetch(
        `/api/auth/me?phone=${encodeURIComponent(normalized)}`
      );
      if (!userRes.ok) {
        toast.error("ثبت‌نام انجام شد اما ورود خودکار ناموفق بود. وارد شوید.");
        setTab("login");
        return;
      }
      const user = await userRes.json();

      const session = await createSession({
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
      });
      if (!session.success) {
        toast.error(session.error);
        setTab("login");
        return;
      }

      toast.success("ثبت‌نام با موفقیت انجام شد! خوش آمدید.");
      router.push(destination ?? "/dashboard");
      router.refresh();
    } catch (err) {
      // Server actions and fetch() both reject here. If the server returned a
      // real message (thrown Server Action error carries it), show that;
      // otherwise fall back to the generic network error.
      const message =
        err instanceof Error && err.message && !/fetch failed|network/i.test(err.message)
          ? err.message
          : "خطای شبکه یا خطای سرور در ثبت‌نام. لطفاً دوباره تلاش کنید.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-navy-800 bg-navy-800 p-8 shadow-sm">
      {/* Tabs */}
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-navy-900 p-1">
        <button
          type="button"
          onClick={() => setTab("login")}
          className={`flex items-center justify-center gap-2 rounded-full py-2 text-sm font-bold transition ${tab === "login"
            ? "bg-turquoise text-navy-900"
            : "text-plum hover:text-turquoise"
            }`}
        >
          <LogIn className="h-4 w-4" />
          ورود
        </button>
        <button
          type="button"
          onClick={() => setTab("register")}
          className={`flex items-center justify-center gap-2 rounded-full py-2 text-sm font-bold transition ${tab === "register"
            ? "bg-crimson text-cream"
            : "text-plum hover:text-crimson-light"
            }`}
        >
          <UserPlus className="h-4 w-4" />
          ثبت‌نام
        </button>
      </div>

      <h1 className="mb-2 text-center text-2xl font-bold text-cream">
        {tab === "login" ? "ورود به حساب" : "ساخت حساب جدید"}
      </h1>
      <p className="mb-6 text-center text-sm text-plum">
        {tab === "login"
          ? "با شماره موبایل و رمز عبور خود وارد شوید"
          : "نام، شماره موبایل و رمز عبور خود را وارد کنید"}
      </p>

      {tab === "login" ? (
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="phone" className="mb-1 block text-sm font-medium text-plum">
              شماره موبایل
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-turquoise" />
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                dir="ltr"
                inputMode="numeric"
                maxLength={11}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                className={`${inputClass} pl-10 text-left`}
                placeholder="09xxxxxxxxx"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-plum">
              رمز عبور
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-turquoise" />
              <input
                id="password"
                name="password"
                type="password"
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} pl-10 text-left`}
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-turquoise py-3 text-sm font-semibold text-navy-900 transition hover:bg-turquoise-light disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            ورود به حساب
          </button>

          <p className="text-center text-sm text-plum">
            حساب ندارید؟{" "}
            <button
              type="button"
              onClick={() => setTab("register")}
              className="font-bold text-turquoise hover:text-turquoise-light"
            >
              ثبت‌نام کنید
            </button>
          </p>
        </form>
      ) : (
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label htmlFor="name" className="mb-1 block text-sm font-medium text-plum">
              نام و نام خانوادگی
            </label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-crimson-light" />
              <input
                id="name"
                name="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`${inputClass} pl-10`}
                placeholder="مثلاً سارا محمدی"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-phone" className="mb-1 block text-sm font-medium text-plum">
              شماره موبایل
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-crimson-light" />
              <input
                id="reg-phone"
                name="phone"
                type="tel"
                required
                dir="ltr"
                inputMode="numeric"
                maxLength={11}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                className={`${inputClass} pl-10 text-left`}
                placeholder="09xxxxxxxxx"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1 block text-sm font-medium text-plum">
              رمز عبور
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-crimson-light" />
              <input
                id="reg-password"
                name="password"
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} pl-10 text-left`}
                placeholder="حداقل ۶ کاراکتر"
              />
            </div>
            <p className="mt-1 text-xs text-plum/70">
              رمز عبور باید حداقل ۶ کاراکتر باشد.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-crimson py-3 text-sm font-semibold text-cream transition hover:bg-crimson-light disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            ثبت‌نام و ورود
          </button>

          <p className="text-center text-sm text-plum">
            قبلاً ثبت‌نام کرده‌اید؟{" "}
            <button
              type="button"
              onClick={() => setTab("login")}
              className="font-bold text-turquoise hover:text-turquoise-light"
            >
              وارد شوید
            </button>
          </p>
        </form>
      )}

      {tab === "login" && (
        <button
          type="button"
          onClick={() => setTab("register")}
          className="mt-4 flex w-full items-center justify-center gap-1 text-sm text-plum hover:text-turquoise"
        >
          <ArrowRight className="h-4 w-4" />
          حساب جدید می‌سازید؟ ثبت‌نام
        </button>
      )}
    </div>
  );
}

// Wrapped in Suspense so useSearchParams() can be read during prerendering
export default function AuthForm({ initialTab }: { initialTab?: Tab }) {
  return (
    <Suspense>
      <AuthFormInner initialTab={initialTab} />
    </Suspense>
  );
}

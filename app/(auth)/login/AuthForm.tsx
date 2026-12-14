"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";

type ApiUser = {
  id: string;
  name: string;
  phone: string;
  role: "MEMBER" | "ADMIN";
};

type ApiError = {
  error?: string;
  detail?: string;
};

function isSafeRelativeUrl(url: string): boolean {
  if (!url || !url.startsWith("/")) return false;
  if (url.startsWith("//") || url.includes("://")) return false;
  return true;
}

/** Normalize Persian/Arabic digits typed into the phone field. */
function normalizePhoneClient(raw: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  let out = "";
  for (const ch of raw) {
    const pIdx = persian.indexOf(ch);
    const aIdx = arabic.indexOf(ch);
    if (pIdx !== -1) out += String(pIdx);
    else if (aIdx !== -1) out += String(aIdx);
    else if (ch >= "0" && ch <= "9") out += ch;
  }
  return out;
}

function AuthTabs({ tab, onTab }: { tab: "login" | "register"; onTab: (t: "login" | "register") => void }) {
  return (
    <div className="mb-8 grid grid-cols-2 gap-1 rounded-full border border-navy-800 bg-navy-800/50 p-1">
      <button
        type="button"
        onClick={() => onTab("login")}
        className={`rounded-full py-2 text-sm font-bold transition-colors ${
          tab === "login"
            ? "bg-turquoise text-navy-900"
            : "text-plum hover:text-cream"
        }`}
      >
        ورود
      </button>
      <button
        type="button"
        onClick={() => onTab("register")}
        className={`rounded-full py-2 text-sm font-bold transition-colors ${
          tab === "register"
            ? "bg-turquoise text-navy-900"
            : "text-plum hover:text-cream"
        }`}
      >
        ثبت‌نام
      </button>
    </div>
  );
}

function AuthFormInner({ initialTab = "login" }: { initialTab?: "login" | "register" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallbackUrl = searchParams.get("callbackUrl") ?? "";
  const callbackUrl = isSafeRelativeUrl(rawCallbackUrl) ? rawCallbackUrl : null;

  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  const handlePhoneChange = (value: string) => {
    setPhone(normalizePhoneClient(value).slice(0, 11));
  };

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    if (!phone || !password) {
      toast.error("شماره موبایل و رمز عبور را وارد کنید.");
      return;
    }
    setPending(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, password }),
      });
      const data = (await res.json().catch(() => null)) as
        | (ApiError & { user?: ApiUser; message?: string })
        | null;

      if (!res.ok) {
        toast.error(data?.error || "خطا در ورود.", {
          description: data?.detail || undefined,
        });
        return;
      }

      toast.success(data?.message || "خوش آمدید!");
      const destination = callbackUrl || (data?.user?.role === "ADMIN" ? "/admin" : "/dashboard");
      router.replace(destination);
      router.refresh();
    } catch {
      toast.error("ارتباط با سرور برقرار نشد. اتصال اینترنت خود را بررسی کنید.");
    } finally {
      setPending(false);
    }
  }

  async function submitRegister(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    if (name.trim().length < 3) {
      toast.error("نام و نام خانوادگی باید حداقل ۳ حرف باشد.");
      return;
    }
    if (!/^09\d{9}$/.test(phone)) {
      toast.error("شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد.");
      return;
    }
    if (password.length < 6) {
      toast.error("رمز عبور باید حداقل ۶ کاراکتر باشد.");
      return;
    }
    setPending(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), phone, password }),
      });
      const data = (await res.json().catch(() => null)) as
        | (ApiError & { user?: ApiUser; message?: string })
        | null;

      if (!res.ok) {
        toast.error(data?.error || "خطا در ثبت‌نام.", {
          description: data?.detail || undefined,
        });
        return;
      }

      toast.success(data?.message || "ثبت‌نام با موفقیت انجام شد!");
      const destination = callbackUrl || (data?.user?.role === "ADMIN" ? "/admin" : "/dashboard");
      router.replace(destination);
      router.refresh();
    } catch {
      toast.error("ارتباط با سرور برقرار نشد. اتصال اینترنت خود را بررسی کنید.");
    } finally {
      setPending(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-navy-800 bg-navy-900 px-4 py-3 text-cream placeholder:text-plum/50 outline-none transition focus:border-turquoise";

  return (
    <div className="w-full max-w-md">
      <AuthTabs tab={tab} onTab={setTab} />

      <div className="rounded-2xl border border-navy-800 bg-navy-900/80 p-6 shadow-soft sm:p-8">
        {tab === "login" ? (
          <form onSubmit={submitLogin} className="space-y-4" noValidate>
            <div>
              <h1 className="text-2xl font-bold text-cream">ورود به باشگاه آوا</h1>
              <p className="mt-1 text-sm text-plum">
                با شماره موبایل و رمز عبور خود وارد شوید.
              </p>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-sm text-plum">شماره موبایل</span>
              <input
                type="tel"
                inputMode="numeric"
                dir="ltr"
                autoComplete="username"
                value={phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                className={`${inputClass} text-right`}
                placeholder="09121234567"
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm text-plum">رمز عبور</span>
              <input
                type="password"
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} text-right`}
                placeholder="••••••••"
                required
              />
            </label>

            <button
              type="submit"
              disabled={pending}
              className="mt-2 w-full rounded-full bg-turquoise py-3 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? "در حال ورود..." : "ورود"}
            </button>

            <p className="text-center text-sm text-plum">
              حساب کاربری ندارید؟{" "}
              <button
                type="button"
                onClick={() => setTab("register")}
                className="font-bold text-turquoise hover:underline"
              >
                ثبت‌نام کنید
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={submitRegister} className="space-y-4" noValidate>
            <div>
              <h1 className="text-2xl font-bold text-cream">ساخت حساب جدید</h1>
              <p className="mt-1 text-sm text-plum">
                در چند ثانیه عضو باشگاه آوا شوید.
              </p>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-sm text-plum">نام و نام خانوادگی</span>
              <input
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
                placeholder="مثلاً سارا محمدی"
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm text-plum">شماره موبایل</span>
              <input
                type="tel"
                inputMode="numeric"
                dir="ltr"
                autoComplete="tel"
                value={phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                className={`${inputClass} text-right`}
                placeholder="09121234567"
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm text-plum">رمز عبور</span>
              <input
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} text-right`}
                placeholder="حداقل ۶ کاراکتر"
                required
              />
            </label>

            <button
              type="submit"
              disabled={pending}
              className="mt-2 w-full rounded-full bg-turquoise py-3 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? "در حال ثبت‌نام..." : "ثبت‌نام"}
            </button>

            <p className="text-center text-sm text-plum">
              قبلاً ثبت‌نام کرده‌اید؟{" "}
              <button
                type="button"
                onClick={() => setTab("login")}
                className="font-bold text-turquoise hover:underline"
              >
                وارد شوید
              </button>
            </p>
          </form>
        )}
      </div>

      <p className="mt-6 text-center text-xs text-plum/70">
        <Link href="/" className="transition-colors hover:text-turquoise">
          بازگشت به صفحه اصلی
        </Link>
      </p>
    </div>
  );
}

export default function AuthForm({ initialTab = "login" }: { initialTab?: "login" | "register" }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] w-full max-w-md items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-navy-800 border-t-turquoise" />
        </div>
      }
    >
      <AuthFormInner initialTab={initialTab} />
    </Suspense>
  );
}

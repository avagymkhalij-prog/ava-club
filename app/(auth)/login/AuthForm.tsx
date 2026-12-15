"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";

type ApiUser = {
  id: string;
  name?: string | null;
  nationalId?: string | null;
  phone?: string | null;
  role?: "MEMBER" | "ADMIN" | string;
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

/** Convert Persian/Arabic digits (۰-۹ / ٠-٩) to English 0-9. */
function normalizeNationalIdClient(raw: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  let out = "";
  for (const ch of raw.trim()) {
    const pIdx = persian.indexOf(ch);
    const aIdx = arabic.indexOf(ch);
    if (pIdx !== -1) out += String(pIdx);
    else if (aIdx !== -1) out += String(aIdx);
    else out += ch;
  }
  return out.trim();
}

/**
 * Safe JSON parsing — never throws. An HTML 500 error page ("500 Internal
 * Server Error.") parses to an empty object and we show a generic Persian
 * error instead of crashing on `JSON.parse: unexpected character '<'`.
 */
async function parseJsonSafe(
  res: Response
): Promise<(ApiError & { user?: ApiUser; message?: string }) | null> {
  try {
    const text = await res.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return {};
    }
  } catch {
    return null;
  }
}

function AuthTabs({
  tab,
  onTab,
}: {
  tab: "login" | "register";
  onTab: (t: "login" | "register") => void;
}) {
  return (
    <div className="mb-8 grid grid-cols-2 gap-1 rounded-full border border-navy-800 bg-navy-800/50 p-1">
      <button
        type="button"
        onClick={() => onTab("login")}
        className={`rounded-full py-2 text-sm font-bold transition-colors ${tab === "login" ? "bg-turquoise text-navy-900" : "text-plum hover:text-cream"
          }`}
      >
        ورود
      </button>
      <button
        type="button"
        onClick={() => onTab("register")}
        className={`rounded-full py-2 text-sm font-bold transition-colors ${tab === "register" ? "bg-turquoise text-navy-900" : "text-plum hover:text-cream"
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
  const [fullName, setFullName] = useState("");
  const [registerNationalId, setRegisterNationalId] = useState("");
  const [loginNationalId, setLoginNationalId] = useState("");
  const [pending, setPending] = useState(false);

  const inputClass =
    "w-full rounded-xl border border-navy-800 bg-navy-900 px-4 py-3 text-cream placeholder:text-plum/50 outline-none transition focus:border-turquoise";

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    const nationalId = normalizeNationalIdClient(loginNationalId);
    if (!nationalId) {
      toast.error("کد ملی را وارد کنید.");
      return;
    }
    setPending(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nationalId }),
      });
      const data = await parseJsonSafe(res);

      if (!res.ok) {
        toast.error(data?.error || "خطا در ورود. لطفاً دوباره تلاش کنید.", {
          description: data?.detail || undefined,
        });
        return;
      }

      toast.success(data?.message || "خوش آمدید!");
      const destination =
        callbackUrl || (data?.user?.role === "ADMIN" ? "/admin" : "/dashboard");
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
    const nationalId = normalizeNationalIdClient(registerNationalId);
    if (fullName.trim().length < 3) {
      toast.error("نام و نام خانوادگی باید حداقل ۳ حرف باشد.");
      return;
    }
    if (!nationalId) {
      toast.error("کد ملی را وارد کنید.");
      return;
    }
    setPending(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: fullName.trim(), nationalId }),
      });
      const data = await parseJsonSafe(res);

      if (!res.ok) {
        toast.error(data?.error || "خطا در ثبت‌نام. لطفاً دوباره تلاش کنید.", {
          description: data?.detail || undefined,
        });
        return;
      }

      toast.success(data?.message || "ثبت‌نام با موفقیت انجام شد!");
      const destination =
        callbackUrl || (data?.user?.role === "ADMIN" ? "/admin" : "/dashboard");
      router.replace(destination);
      router.refresh();
    } catch {
      toast.error("ارتباط با سرور برقرار نشد. اتصال اینترنت خود را بررسی کنید.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <AuthTabs tab={tab} onTab={setTab} />

      <div className="rounded-2xl border border-navy-800 bg-navy-900/80 p-6 shadow-soft sm:p-8">
        {tab === "login" ? (
          <form onSubmit={submitLogin} className="space-y-4" noValidate>
            <div>
              <h1 className="text-2xl font-bold text-cream">ورود به باشگاه آوا</h1>
              <p className="mt-1 text-sm text-plum">فقط کد ملی خود را وارد کنید.</p>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-sm text-plum">کد ملی</span>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                autoComplete="username"
                value={loginNationalId}
                onChange={(e) =>
                  setLoginNationalId(normalizeNationalIdClient(e.target.value).slice(0, 15))
                }
                className={`${inputClass} text-right`}
                placeholder="0012345678"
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
              <h1 className="text-2xl font-bold text-cream">ثبت‌نام اولیه</h1>
              <p className="mt-1 text-sm text-plum">
                در چند ثانیه عضو باشگاه آوا شوید.
              </p>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-sm text-plum">نام و نام خانوادگی</span>
              <input
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
                placeholder="مثلاً سارا محمدی"
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm text-plum">کد ملی</span>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                autoComplete="off"
                value={registerNationalId}
                onChange={(e) =>
                  setRegisterNationalId(normalizeNationalIdClient(e.target.value).slice(0, 15))
                }
                className={`${inputClass} text-right`}
                placeholder="0012345678"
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

export default function AuthForm({
  initialTab = "login",
}: {
  initialTab?: "login" | "register";
}) {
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

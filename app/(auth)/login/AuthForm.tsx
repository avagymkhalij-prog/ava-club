"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

type ApiUser = {
  id: string;
  name: string | null;
  nationalId: string | null;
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

/** Normalize Persian/Arabic digits typed into the کد ملی field. */
function normalizeNationalIdClient(raw: string): string {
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

/**
 * Parse an API response body safely: always read text first, then try
 * JSON.parse. If the server ever returns HTML (error page) or empty text,
 * we get null instead of a client-side crash.
 */
async function parseJsonSafe(res: Response): Promise<(ApiError & { user?: ApiUser }) | null> {
  try {
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function AuthTabs({ tab, onTab }: { tab: "login" | "register"; onTab: (t: "login" | "register") => void }) {
  return (
    <div className="mb-8 grid grid-cols-2 gap-1 rounded-full border border-navy-800 bg-navy-800/50 p-1">
      <button
        type="button"
        onClick={() => onTab("login")}
        className={`min-h-11 rounded-full py-2 text-sm font-bold transition-colors ${tab === "login"
          ? "bg-turquoise text-navy-900"
          : "text-plum hover:text-cream"
          }`}
      >
        ورود
      </button>
      <button
        type="button"
        onClick={() => onTab("register")}
        className={`min-h-11 rounded-full py-2 text-sm font-bold transition-colors ${tab === "register"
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
  const searchParams = useSearchParams();
  const rawCallbackUrl = searchParams.get("callbackUrl") ?? "";
  const callbackUrl = isSafeRelativeUrl(rawCallbackUrl) ? rawCallbackUrl : null;

  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [name, setName] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [pending, setPending] = useState(false);

  const handleNationalIdChange = (value: string) => {
    setNationalId(normalizeNationalIdClient(value).slice(0, 15));
  };

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    if (nationalId.length < 5) {
      toast.error("کد ملی را کامل وارد کنید.");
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
        toast.error(data?.error || "خطا در ورود.", {
          description: data?.detail || undefined,
        });
        return;
      }

      toast.success("خوش آمدید! در حال انتقال به پنل ورزشکار...");
      const destination =
        callbackUrl || (data?.user?.role === "ADMIN" ? "/admin" : "/dashboard");
      // Hard navigation: guarantees the freshly-set HTTP-only cookie is sent
      // with the request and the RSC/router cache cannot keep serving the
      // login page state (router.replace alone can stall on the cached RSC).
      window.location.assign(destination);
    } catch {
      toast.error("ارتباط با سرور برقرار نشد. اتصال اینترنت خود را بررسی کنید.");
    } finally {
      setPending(false);
    }
  }

  async function submitRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    if (name.trim().length < 2) {
      toast.error("نام و نام خانوادگی باید حداقل ۲ حرف باشد.");
      return;
    }
    if (nationalId.length < 5) {
      toast.error("کد ملی باید بین ۵ تا ۱۵ رقم باشد.");
      return;
    }
    // Collect the remaining optional profile fields straight from the form —
    // they are all optional so no extra client-side validation is needed.
    const fd = new FormData(e.currentTarget);
    const profile = Object.fromEntries(
      (
        [
          "fatherName", "birthDate", "issuePlace", "job", "phone",
          "emergencyPhone", "address", "height", "weight", "howFound",
          "sportsHistory", "medicalHistory",
        ] as const
      ).map((k) => [k, String(fd.get(k) ?? "").trim()])
    );
    setPending(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), nationalId, ...profile }),
      });
      const data = await parseJsonSafe(res);

      if (!res.ok) {
        toast.error(data?.error || "خطا در ثبت‌نام.", {
          description: data?.detail || undefined,
        });
        return;
      }

      toast.success("ثبت‌نام با موفقیت انجام شد! به پنل ورزشکار خوش آمدید.");
      const destination = callbackUrl || "/dashboard";
      // Hard navigation — same reason as submitLogin above.
      window.location.assign(destination);
    } catch {
      toast.error("ارتباط با سرور برقرار نشد. اتصال اینترنت خود را بررسی کنید.");
    } finally {
      setPending(false);
    }
  }

  const inputClass =
    "w-full min-h-12 rounded-xl border border-navy-800 bg-navy-900 px-4 py-3 text-base text-cream placeholder:text-plum/50 outline-none transition focus:border-turquoise";

  return (
    <div className="w-full max-w-md">
      <AuthTabs tab={tab} onTab={setTab} />

      <div className="rounded-2xl border border-navy-800 bg-navy-900/80 p-5 shadow-soft sm:p-8">
        {tab === "login" ? (
          <form onSubmit={submitLogin} className="space-y-4" noValidate>
            <div>
              <h1 className="text-2xl font-bold text-cream">ورود به باشگاه آوا</h1>
              <p className="mt-1 text-sm text-plum">
                فقط کد ملی خود را وارد کنید و مستقیم به پنل ورزشکار بروید.
              </p>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-sm text-plum">کد ملی</span>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                autoComplete="username"
                value={nationalId}
                onChange={(e) => handleNationalIdChange(e.target.value)}
                className={`${inputClass} text-right`}
                placeholder="۱۳۹۸۷۶۵۴۳۲ یا 1398765432"
                required
              />
            </label>

            <button
              type="submit"
              disabled={pending}
              className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-turquoise px-4 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {pending ? "در حال ورود..." : "ورود به پنل ورزشکار"}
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
          <form onSubmit={submitRegister} data-form="register-14-fields" className="space-y-4" noValidate>
            <div>
              <h1 className="text-2xl font-bold text-cream">ساخت حساب جدید</h1>
              <p className="mt-1 text-sm text-plum">
                فرم عضویت باشگاه آوا را کامل کنید — بدون رمز عبور.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm text-plum">نام و نام خانوادگی *</span>
                <input
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                  placeholder="مثلاً سارا محمدی"
                  required
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm text-plum">کد ملی *</span>
                <input
                  name="nationalId"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  autoComplete="off"
                  value={nationalId}
                  onChange={(e) => handleNationalIdChange(e.target.value)}
                  className={`${inputClass} text-right`}
                  placeholder="۱۳۹۸۷۶۵۴۳۲ یا 1398765432"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm text-plum">نام پدر</span>
                <input name="fatherName" type="text" className={inputClass} placeholder="مثلاً محمد" />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm text-plum">تاریخ تولد</span>
                <input name="birthDate" type="text" className={inputClass} placeholder="مثلاً ۱۳۷۵/۰۴/۱۵" />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm text-plum">صادره</span>
                <input name="issuePlace" type="text" className={inputClass} placeholder="مثلاً تهران" />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm text-plum">شغل</span>
                <input name="job" type="text" className={inputClass} placeholder="مثلاً معلم" />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm text-plum">شماره تماس</span>
                <input name="phone" type="tel" inputMode="numeric" dir="ltr" autoComplete="tel" className={`${inputClass} text-right`} placeholder="09121234567" />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm text-plum">شماره تماس اضطراری</span>
                <input name="emergencyPhone" type="tel" inputMode="numeric" dir="ltr" className={`${inputClass} text-right`} placeholder="09121234567" />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm text-plum">آدرس</span>
                <textarea name="address" rows={2} className={`${inputClass} resize-y`} placeholder="آدرس محل سکونت" />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm text-plum">قد (سانتی‌متر)</span>
                <input name="height" type="text" inputMode="numeric" dir="ltr" className={`${inputClass} text-right`} placeholder="165" />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm text-plum">وزن (کیلوگرم)</span>
                <input name="weight" type="text" inputMode="numeric" dir="ltr" className={`${inputClass} text-right`} placeholder="55" />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm text-plum">نحوه آشنایی با باشگاه</span>
                <input name="howFound" type="text" className={inputClass} placeholder="مثلاً از طریق اینستاگرام" />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm text-plum">سابقه ورزشی</span>
                <textarea name="sportsHistory" rows={2} className={`${inputClass} resize-y`} placeholder="مثلاً دو سال والیبال در مدرسه" />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm text-plum">سابقه بیماری</span>
                <textarea name="medicalHistory" rows={2} className={`${inputClass} resize-y`} placeholder="در صورت نداشتن، خالی بگذارید" />
              </label>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-turquoise px-4 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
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
        <Link href="/" prefetch className="transition-colors hover:text-turquoise">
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

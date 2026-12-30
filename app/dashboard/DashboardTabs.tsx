"use client";

// Tabbed dashboard content: کلاس‌های من / شهریه ماه جاری / سابقه حضور.
// Styled to match the homepage segmented control (dark navy + turquoise pill
// tabs, fade-in panel). All mutations (cancel booking / receipt submit) run
// through server actions or scoped API endpoints with spinners + toasts, so
// nothing can double-submit and no raw HTML 500 page can crash the client.
import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CalendarCheck, CreditCard, Activity, Loader2, X, Clock, User } from "lucide-react";
import PaymentReceiptForm from "./PaymentReceiptForm";
import OnlinePaymentButton from "./OnlinePaymentButton";
import ProfilePanel from "./ProfilePanel";

type Booking = {
  id: string;
  status: string;
  classSlug: string | null;
  classTitle: string | null;
  trainerName: string | null;
  dayType: string | null;
  startTime: string | null;
  endTime: string | null;
};

type AttendanceRow = {
  id: string;
  month: string;
  status: string;
  label: string;
};

type DailyAttendanceRow = {
  id: string;
  date: string;
  status: string;
  classTitle: string | null;
};

const TABS = [
  { key: "classes", label: "کلاس‌های من", icon: CalendarCheck },
  { key: "tuition", label: "شهریه ماه جاری", icon: CreditCard },
  { key: "attendance", label: "سابقه حضور", icon: Activity },
  { key: "profile", label: "اطلاعات شخصی", icon: User },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const BOOKING_STATUS: Record<string, { label: string; className: string }> = {
  PENDING: { label: "در انتظار تأیید", className: "bg-crimson/20 text-crimson-light" },
  CONFIRMED: { label: "تأیید شده", className: "bg-turquoise/15 text-turquoise-light" },
  ATTENDED: { label: "حاضر شده", className: "bg-turquoise/15 text-turquoise-light" },
  NO_SHOW: { label: "عدم حضور", className: "bg-plum/20 text-plum" },
};

const ATTENDANCE_STATUS: Record<string, { label: string; className: string }> = {
  PRESENT: { label: "حاضر", className: "bg-turquoise/15 text-turquoise-light" },
  ABSENT: { label: "غایب", className: "bg-crimson/20 text-crimson-light" },
  PENDING: { label: "در انتظار ثبت", className: "bg-plum/10 text-plum" },
};

// ---------- کلاس‌های من ----------

function BookingsPanel({ bookings }: { bookings: Booking[] }) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  async function cancelBooking(bookingId: string) {
    if (cancellingId) return; // prevent double-submit
    setCancellingId(bookingId);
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
        data = null; // HTML error page or empty body — never crash
      }
      if (!res.ok) {
        toast.error(data?.error ?? "خطا در لغو رزرو.");
        return;
      }
      toast.success(data?.message ?? "رزرو لغو شد.");
      // Reload so the server-rendered list drops the cancelled row.
      window.location.reload();
    } catch {
      toast.error("خطای شبکه. لطفاً دوباره تلاش کنید.");
    } finally {
      setCancellingId(null);
    }
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl bg-navy-900/60 p-8 text-center">
        <span className="text-4xl" aria-hidden>
          📅
        </span>
        <h3 className="mt-3 text-lg font-bold text-cream">
          هنوز هیچ کلاسی رزرو نکرده‌اید
        </h3>
        <p className="mt-2 text-sm leading-7 text-plum">
          از میان یوگا، کراس فیت، TRX، تکواندو و بقیه کلاس‌ها، سانس مناسب خود را
          پیدا کنید و همین حالا رزرو کنید.
        </p>
        <Link
          href="/dashboard/book"
          prefetch
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-turquoise px-8 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light"
        >
          رزرو کلاس جدید
        </Link>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {bookings.map((b) => {
        const st = BOOKING_STATUS[b.status] ?? {
          label: b.status,
          className: "bg-plum/10 text-plum",
        };
        return (
          <li
            key={b.id}
            className="rounded-2xl border border-navy bg-navy-900/60 p-4 transition hover:border-turquoise/40"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="break-anywhere min-w-0 text-base font-bold text-cream">
                {b.classTitle ?? "کلاس"}
              </h3>
              <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${st.className}`}>
                {st.label}
              </span>
            </div>
            <dl className="mt-2 space-y-1.5 text-sm text-plum">
              <div className="flex items-center justify-between gap-3">
                <dt className="shrink-0 text-plum/70">مربی</dt>
                <dd className="min-w-0 text-left font-semibold text-turquoise-light">
                  {b.trainerName || "تعیین نشده"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="shrink-0 text-plum/70">روز</dt>
                <dd className="min-w-0 text-left font-semibold">{b.dayType ?? "—"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="shrink-0 text-plum/70">ساعت</dt>
                <dd className="min-w-0 text-left font-semibold" dir="ltr">
                  {b.startTime}–{b.endTime}
                </dd>
              </div>
            </dl>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {b.classSlug ? (
                <Link
                  href={`/classes/${b.classSlug}`}
                  prefetch
                  className="flex min-h-11 items-center justify-center rounded-full border border-turquoise/40 text-sm font-bold text-turquoise-light transition hover:bg-turquoise/10"
                >
                  جزئیات کلاس
                </Link>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => cancelBooking(b.id)}
                disabled={cancellingId !== null}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-crimson/40 text-sm font-bold text-crimson-light transition hover:bg-crimson/10 disabled:opacity-60"
              >
                {cancellingId === b.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <X className="h-4 w-4" aria-hidden />
                )}
                {cancellingId === b.id ? "در حال لغو..." : "لغو رزرو"}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

type PaymentRow = {
  id: string;
  monthLabel: string | null;
  month: string | null;
  amount: number;
  method: string;
  status: string;
  refId: string | null;
  receiptCode: string | null;
  createdAt: string;
};

// ---------- شهریه ماه جاری ----------

const PAYMENT_METHOD_FA: Record<string, string> = {
  ZARINPAL: "آنلاین",
  RECEIPT: "فیش دستی",
};

const PAYMENT_STATUS_FA: Record<string, { label: string; className: string }> = {
  PAID: { label: "پرداخت شده", className: "bg-turquoise/15 text-turquoise-light" },
  PENDING: { label: "در انتظار تأیید", className: "bg-crimson/20 text-crimson-light" },
  FAILED: { label: "ناموفق", className: "bg-crimson text-cream" },
  REJECTED: { label: "رد شده", className: "bg-crimson text-cream" },
  UNPAID: { label: "پرداخت نشده", className: "bg-plum/10 text-plum" },
};

function PaymentHistory({ payments }: { payments: PaymentRow[] }) {
  if (payments.length === 0) {
    return (
      <p className="rounded-2xl bg-navy-900/60 p-5 text-center text-sm text-plum/70">
        هنوز پرداختی ثبت نشده است.
      </p>
    );
  }
  return (
    <div className="overflow-hidden rounded-2xl bg-navy-900/60">
      <h4 className="border-b border-navy px-4 py-3 text-sm font-bold text-cream">
        تاریخچه پرداخت‌ها
      </h4>
      <ul className="divide-y divide-navy">
        {payments.map((p) => {
          const st = PAYMENT_STATUS_FA[p.status] ?? {
            label: p.status,
            className: "bg-plum/10 text-plum",
          };
          const code = p.refId || p.receiptCode || "";
          return (
            <li key={p.id} className="px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-anywhere text-sm font-bold text-cream">
                    {p.monthLabel || p.month || "—"}
                  </p>
                  <p className="mt-0.5 text-xs text-plum/80" dir="ltr">
                    {p.amount.toLocaleString("fa-IR")} تومان · {PAYMENT_METHOD_FA[p.method] ?? p.method}
                    {code ? ` · ${code}` : ""}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${st.className}`}>
                  {st.label}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TuitionPanel({
  monthLabel,
  amountLabel,
  statusBadge,
  receiptDisabled,
  currentRefId,
  currentReceiptCode,
  onlineEnabled,
  payments,
}: {
  monthLabel: string;
  amountLabel: string;
  statusBadge: { label: string; className: string } | null;
  receiptDisabled: boolean;
  currentRefId: string | null;
  currentReceiptCode: string | null;
  onlineEnabled: boolean;
  payments: PaymentRow[];
}) {
  const paidCode = currentRefId || currentReceiptCode || "";
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 rounded-2xl bg-navy-900/60 p-4 sm:grid-cols-3">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-plum/10 p-2.5 text-plum" aria-hidden>
            <Clock className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-plum/70">ماه</p>
            <p className="mt-0.5 break-anywhere font-bold text-cream">{monthLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-plum/10 p-2.5 text-plum" aria-hidden>
            <User className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-plum/70">مبلغ ماهانه</p>
            <p className="mt-0.5 break-anywhere font-bold text-cream" dir="ltr">
              {amountLabel}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-plum/10 p-2.5 text-plum" aria-hidden>
            <CreditCard className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-plum/70">وضعیت پرداخت</p>
            {statusBadge ? (
              <p
                className={`mt-0.5 inline-block rounded-full px-3 py-0.5 text-xs font-bold ${statusBadge.className}`}
              >
                {statusBadge.label}
              </p>
            ) : (
              <p className="mt-0.5 font-bold text-plum">—</p>
            )}
          </div>
        </div>
      </div>

      {/* Paid lock: prominent green badge disables everything below */}
      {receiptDisabled ? (
        <div className="rounded-2xl border border-turquoise/40 bg-turquoise/10 p-5 text-center">
          <p className="text-base font-bold text-turquoise-light">
            ✓ شهریه این ماه پرداخت شده است
          </p>
          {paidCode && (
            <p className="mt-2 text-xs text-plum/80" dir="ltr">
              کد پیگیری: <span className="font-bold text-turquoise-light">{paidCode}</span>
            </p>
          )}
        </div>
      ) : (
        <>
          {/* Primary: Zarinpal online payment */}
          {onlineEnabled ? (
            <OnlinePaymentButton />
          ) : (
            <p className="rounded-2xl bg-navy-900/60 p-4 text-center text-xs leading-6 text-plum/70">
              درگاه پرداخت آنلاین هنوز فعال نشده است؛ فعلاً از ثبت رسید دستی استفاده کنید.
            </p>
          )}

          {/* Secondary: manual receipt */}
          <div className="rounded-2xl border border-navy bg-navy-900/40 p-4">
            <p className="mb-2 text-xs leading-6 text-plum/80">
              پرداخت حضوری یا کارت‌به‌کارت انجام داده‌اید؟ کد رسید را ثبت کنید تا
              مدیر آن را تأیید کند.
            </p>
            <PaymentReceiptForm disabled={false} currentRefId={currentReceiptCode} />
          </div>
        </>
      )}

      <PaymentHistory payments={payments} />
    </div>
  );
}

// ---------- سابقه حضور ----------

function AttendancePanel({
  attendances,
  dailyAttendance,
}: {
  attendances: AttendanceRow[];
  dailyAttendance: DailyAttendanceRow[];
}) {
  if (attendances.length === 0 && dailyAttendance.length === 0) {
    return (
      <p className="flex items-center justify-center gap-2 rounded-2xl bg-navy-900/60 p-8 text-center text-sm text-plum/70">
        <Clock className="h-4 w-4 shrink-0" aria-hidden />
        هنوز سابقه حضوری ثبت نشده است. با اولین حضور در باشگاه، این بخش تکمیل
        می‌شود.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {dailyAttendance.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-bold text-turquoise-light">
            حضور و غیاب کلاس‌ها (ثبت‌شده توسط مربی)
          </h3>
          <ul className="divide-y divide-navy rounded-2xl bg-navy-900/60 px-4">
            {dailyAttendance.map((d) => {
              const st = ATTENDANCE_STATUS[d.status] ?? {
                label: d.status === "ABSENT" ? "غایب" : d.status,
                className: "bg-plum/10 text-plum",
              };
              return (
                <li key={d.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="break-anywhere font-semibold text-cream">
                    {new Date(d.date).toLocaleDateString("fa-IR")}
                    {d.classTitle ? ` — ${d.classTitle}` : ""}
                  </span>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${st.className}`}>
                    {st.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {attendances.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-bold text-turquoise-light">سابقه ماهانه</h3>
          <ul className="divide-y divide-navy rounded-2xl bg-navy-900/60 px-4">
            {attendances.map((a) => {
              const st = ATTENDANCE_STATUS[a.status] ?? {
                label: a.status,
                className: "bg-plum/10 text-plum",
              };
              return (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="break-anywhere font-semibold text-cream">{a.label}</span>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${st.className}`}>
                    {st.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

// ---------- Shell ----------

export default function DashboardTabs({
  bookings,
  attendance,
  dailyAttendance = [],
  tuition,
  profile,
}: {
  bookings: Booking[];
  attendance: AttendanceRow[];
  dailyAttendance?: DailyAttendanceRow[];
  profile: Parameters<typeof ProfilePanel>[0]["profile"];
  tuition: {
    monthLabel: string;
    amountLabel: string;
    statusBadge: { label: string; className: string } | null;
    receiptDisabled: boolean;
    currentRefId: string | null;
    currentReceiptCode: string | null;
    onlineEnabled: boolean;
    payments: PaymentRow[];
  };
}) {
  const [tab, setTab] = useState<TabKey>("classes");

  // Deep-link support: /dashboard?tab=tuition (or attendance) opens that tab
  // directly — the booking flow lands here with ?tab=classes.
  useEffect(() => {
    const applyHash = () => {
      const params = new URLSearchParams(window.location.search);
      let t = params.get("tab");
      if (!t && window.location.hash.startsWith("#tab-")) {
        t = window.location.hash.slice(5); // "#tab-athletes" → "athletes"
      }
      if (
        t === "classes" || t === "tuition" || t === "attendance" ||
        t === "profile" || t === "athletes" || t === "bookings" || t === "payments"
      ) {
        // Map admin-style keys onto the dashboard tabs where they overlap.
        const key = t === "athletes" || t === "bookings" ? "classes"
          : t === "payments" ? "tuition" : t;
        setTab(key as TabKey);
      }
    };
    applyHash();
    window.addEventListener("popstate", applyHash);
    window.addEventListener("hashchange", applyHash);
    return () => {
      window.removeEventListener("popstate", applyHash);
      window.removeEventListener("hashchange", applyHash);
    };
  }, []);

  return (
    <section className="card-surface p-4 sm:p-6">
      {/* Segmented control — same design language as the homepage/admin tabs */}
      <div
        role="tablist"
        aria-label="بخش‌های پنل ورزشکار"
        className="mx-auto mb-6 flex w-full max-w-lg items-center gap-1 rounded-full border border-navy bg-navy-900/60 p-1.5"
      >
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`dash-tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`dash-panel-${key}`}
            onClick={() => setTab(key)}
            className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[13px] font-bold transition-all duration-200 sm:text-sm ${tab === key
              ? "bg-turquoise text-navy-900 shadow-soft"
              : "text-plum hover:text-cream"
              }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      <div
        key={tab}
        role="tabpanel"
        id={`dash-panel-${tab}`}
        aria-labelledby={`dash-tab-${tab}`}
        className="animate-[fadeIn_.25s_ease-out]"
      >
        {tab === "classes" && <BookingsPanel bookings={bookings} />}
        {tab === "tuition" && (
          <TuitionPanel
            monthLabel={tuition.monthLabel}
            amountLabel={tuition.amountLabel}
            statusBadge={tuition.statusBadge}
            receiptDisabled={tuition.receiptDisabled}
            currentRefId={tuition.currentRefId}
            currentReceiptCode={tuition.currentReceiptCode}
            onlineEnabled={tuition.onlineEnabled}
            payments={tuition.payments}
          />
        )}
        {tab === "attendance" && <AttendancePanel attendances={attendance} dailyAttendance={dailyAttendance} />}
        {tab === "profile" && <ProfilePanel profile={profile} />}
      </div>
    </section>
  );
}

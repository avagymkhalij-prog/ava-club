"use client";

// Lightweight tabbed overview for /admin matching the homepage tab design
// (segmented control + fade-in panel): ورزشکاران / رزروها / شهریه‌ها.
// All data is fetched server-side (with try/catch) and passed in as props —
// this component is presentational only.
import { useEffect, useState } from "react";
import { CalendarCheck, CreditCard, Users, Loader2 } from "lucide-react";
import PaymentStatusToggle from "./PaymentStatusToggle";

export type AdminAthlete = {
  id: string;
  name: string | null;
  nationalId: string;
  createdAt: string;
};

export type AdminBooking = {
  id: string;
  status: string;
  createdAt: string;
  athleteName: string | null;
  classTitle: string | null;
  trainerName: string | null;
  dayType: string | null;
  startTime: string | null;
  endTime: string | null;
};

export type AdminPayment = {
  id: string;
  amount: number;
  status: string;
  refId: string | null;
  month: string | null;
  createdAt: string;
  athleteName: string | null;
};

type TabKey = "athletes" | "bookings" | "payments";

const TABS: { key: TabKey; label: string; icon: typeof Users }[] = [
  { key: "athletes", label: "ورزشکاران", icon: Users },
  { key: "bookings", label: "رزروها", icon: CalendarCheck },
  { key: "payments", label: "شهریه‌ها", icon: CreditCard },
];

const BOOKING_STATUS: Record<string, { label: string; className: string }> = {
  PENDING: { label: "در انتظار تأیید", className: "bg-crimson/20 text-crimson-light" },
  CONFIRMED: { label: "تأیید شده", className: "bg-turquoise/15 text-turquoise-light" },
  ATTENDED: { label: "حاضر شده", className: "bg-turquoise/15 text-turquoise-light" },
  NO_SHOW: { label: "عدم حضور", className: "bg-plum/20 text-plum" },
  CANCELLED: { label: "لغو شده", className: "bg-crimson text-cream" },
};

const PAYMENT_STATUS: Record<string, { label: string; className: string }> = {
  PAID: { label: "پرداخت شده", className: "bg-turquoise/15 text-turquoise-light" },
  PENDING: { label: "در انتظار تأیید", className: "bg-amber-400/10 text-turquoise-light border border-turquoise/50" },
  UNPAID: { label: "پرداخت نشده", className: "bg-crimson text-cream" },
  FAILED: { label: "ناموفق", className: "bg-crimson text-cream" },
  REFUNDED: { label: "بازگشت داده شده", className: "bg-plum/20 text-plum" },
};

function EmptyState({ message }: { message: string }) {
  return (
    <p className="py-10 text-center text-sm text-plum/70">{message}</p>
  );
}

export default function AdminTabs({
  athletes,
  bookings,
  payments,
}: {
  athletes: AdminAthlete[];
  bookings: AdminBooking[];
  payments: AdminPayment[];
}) {
  const [tab, setTab] = useState<TabKey>("athletes");

  // Deep-link support: /admin#tab-payments opens that tab directly.
  useEffect(() => {
    const applyHash = () => {
      const h = window.location.hash;
      if (h === "#tab-athletes" || h === "#tab-bookings" || h === "#tab-payments") {
        setTab(h.slice(5) as TabKey);
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  return (
    <section className="rounded-3xl border border-navy-800 bg-navy-800 p-4 shadow-soft sm:p-6">
      {/* Segmented control — same design language as the homepage tabs */}
      <div
        role="tablist"
        aria-label="خلاصه مدیریت"
        className="mx-auto mb-6 flex w-full max-w-md items-center gap-1 rounded-full border border-navy bg-navy-900/60 p-1.5"
      >
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`admin-tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`admin-panel-${key}`}
            onClick={() => setTab(key)}
            className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-bold transition-all duration-200 ${tab === key
              ? "bg-turquoise text-navy-900 shadow-soft"
              : "text-plum hover:text-cream"
              }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            {label}
          </button>
        ))}
      </div>

      <div
        key={tab}
        role="tabpanel"
        id={`admin-panel-${tab}`}
        aria-labelledby={`admin-tab-${tab}`}
        className="animate-[fadeIn_.25s_ease-out]"
      >
        {/* ---------- ورزشکاران ---------- */}
        {tab === "athletes" &&
          (athletes.length === 0 ? (
            <EmptyState message="هنوز ورزشکاری ثبت‌نام نکرده است." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b border-navy text-xs text-plum/70">
                    <th className="px-3 py-3 font-bold">نام</th>
                    <th className="px-3 py-3 font-bold">کد ملی</th>
                    <th className="px-3 py-3 font-bold">تاریخ ثبت‌نام</th>
                  </tr>
                </thead>
                <tbody>
                  {athletes.map((a) => (
                    <tr key={a.id} className="border-b border-navy last:border-0 hover:bg-navy-900/50">
                      <td className="px-3 py-3 font-bold text-cream">{a.name ?? "—"}</td>
                      <td className="px-3 py-3 text-plum" dir="ltr">{a.nationalId}</td>
                      <td className="px-3 py-3 text-plum/80">
                        {new Date(a.createdAt).toLocaleDateString("fa-IR")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {/* ---------- رزروها ---------- */}
        {tab === "bookings" &&
          (bookings.length === 0 ? (
            <EmptyState message="هنوز رزروی ثبت نشده است." />
          ) : (
            <ul className="divide-y divide-navy">
              {bookings.map((b) => {
                const st = BOOKING_STATUS[b.status] ?? {
                  label: b.status,
                  className: "bg-plum/20 text-plum",
                };
                return (
                  <li key={b.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-anywhere text-sm font-bold text-cream">
                          {b.classTitle ?? "کلاس حذف‌شده"} — {b.athleteName ?? "ورزشکار"}
                        </p>
                        <p className="mt-0.5 text-xs text-plum/80">
                          مربی: {b.trainerName || "تعیین نشده"} · {b.dayType ?? "—"} ·{" "}
                          <span dir="ltr">{b.startTime}–{b.endTime}</span> ·{" "}
                          {new Date(b.createdAt).toLocaleDateString("fa-IR")}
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
          ))}

        {/* ---------- شهریه‌ها ---------- */}
        {tab === "payments" &&
          (payments.length === 0 ? (
            <EmptyState message="هنوز فیش پرداختی ثبت نشده است." />
          ) : (
            <ul className="divide-y divide-navy">
              {payments.map((p) => {
                const st = PAYMENT_STATUS[p.status] ?? {
                  label: p.status,
                  className: "bg-plum/20 text-plum",
                };
                return (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="break-anywhere text-sm font-bold text-cream">
                        {p.athleteName ?? "ورزشکار"} —{" "}
                        <span dir="ltr">{p.amount.toLocaleString("fa-IR")}</span> تومان
                      </p>
                      <p className="mt-0.5 break-anywhere text-xs text-plum/80">
                        {p.month ? `ماه ${p.month} · ` : ""}
                        رسید: <span dir="ltr">{p.refId ?? "—"}</span> ·{" "}
                        {new Date(p.createdAt).toLocaleDateString("fa-IR")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${st.className}`}>
                        {st.label}
                      </span>
                      {/* Quick confirm / pending toggle (schema supports status) */}
                      <PaymentStatusToggle paymentId={p.id} approved={p.status === "PAID"} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ))}
      </div>
    </section>
  );
}

// Small helper re-export so the tab panel can show a spinner icon inline
// without importing lucide again in two places.
export { Loader2 as TabSpinner };

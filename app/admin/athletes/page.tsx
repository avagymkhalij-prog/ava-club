import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/server-session";
import { isAdminUser } from "@/lib/admin-auth";
import { updateBookingStatus, verifyPayment } from "../content-actions";
import { exportAthletesCsv } from "../export-actions";
import CsvExportButton from "../CsvExportButton";
import { ActionButtons } from "./ActionButtons";

export const dynamic = "force-dynamic";

const PAYMENT_STATUS_FA: Record<string, { label: string; className: string }> = {
  PAID: { label: "پرداخت شده", className: "bg-turquoise/15 text-turquoise-light" },
  PENDING: { label: "در انتظار بررسی", className: "bg-crimson/20 text-crimson-light" },
  UNPAID: { label: "رد شده / پرداخت نشده", className: "bg-crimson text-cream" },
  FAILED: { label: "ناموفق", className: "bg-crimson text-cream" },
  REFUNDED: { label: "برگشتی", className: "bg-plum/20 text-plum" },
};

const BOOKING_STATUS_FA: Record<string, { label: string; className: string }> = {
  PENDING: { label: "در انتظار تأیید", className: "bg-crimson/20 text-crimson-light" },
  CONFIRMED: { label: "تأیید شده", className: "bg-turquoise/15 text-turquoise-light" },
  ATTENDED: { label: "حاضر شده", className: "bg-turquoise/15 text-turquoise-light" },
  NO_SHOW: { label: "عدم حضور", className: "bg-plum/20 text-plum" },
  CANCELLED: { label: "لغو شده", className: "bg-crimson text-cream" },
};

export default async function AdminAthletesPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!(await isAdminUser(session))) redirect("/dashboard?admin=0");

  const [athletes, payments, bookings] = await Promise.all([
    prisma.user
      .findMany({ orderBy: { createdAt: "desc" }, take: 100 })
      .catch(() => []),
    prisma.payment
      .findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { user: { select: { name: true, nationalId: true } } },
      })
      .catch(() => []),
    prisma.booking
      .findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          user: { select: { name: true } },
          class: { select: { title: true } },
        },
      })
      .catch(() => []),
  ]);

  let __debugError = "";
  let __content: React.ReactNode = null;
  try {
    __content = (
  <div className="space-y-8">
      {/* ورزشکاران */}
      <section>
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-cream">ورزشکاران و شهریه‌ها</h1>
          <CsvExportButton exportAction={exportAthletesCsv} />
        </div>
        <p className="mt-1 text-sm text-plum">
          {athletes.length.toLocaleString("fa-IR")} ورزشکار ثبت‌نام شده است.
        </p>

        <div className="mt-4 overflow-hidden card-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-navy-900 text-cream">
                <tr>
                  <th className="p-4 font-bold">نام</th>
                  <th className="p-4 font-bold">کد ملی</th>
                  <th className="p-4 font-bold">تاریخ ثبت‌نام</th>
                </tr>
              </thead>
              <tbody>
                {athletes.length === 0 && (
                  <tr>
                    <td colSpan={3} className="p-8 text-center text-plum/70">
                      هنوز ورزشکاری ثبت‌نام نکرده است.
                    </td>
                  </tr>
                )}
                {athletes.map((a) => (
                  <tr key={a.id} className="border-t border-navy">
                    <td className="p-4 font-bold text-cream">{a.name ?? "—"}</td>
                    <td className="p-4 text-plum" dir="ltr">{a.nationalId}</td>
                    <td className="p-4 text-plum/70">
                      {new Date(a.createdAt).toLocaleDateString("fa-IR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* فیش‌های شهریه */}
      <section>
        <h2 className="text-xl font-bold text-cream">رسیدهای شهریه (تأیید / رد)</h2>
        <div className="mt-4 space-y-3">
          {payments.length === 0 && (
            <p className="rounded-3xl bg-navy-800 p-6 text-center text-plum/70">
              هنوز رسیدی ثبت نشده است.
            </p>
          )}
          {payments.map((p) => {
            const st = PAYMENT_STATUS_FA[p.status] ?? { label: p.status, className: "bg-plum/20 text-plum" };
            return (
              <div
                key={p.id}
                className="flex flex-col gap-3 card-surface p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-base font-bold text-cream">
                    {p.user?.name ?? "ورزشکار"} —{" "}
                    <span dir="ltr">{p.amount.toLocaleString("fa-IR")}</span> تومان
                  </p>
                  <p className="mt-1 text-xs text-plum/80">
                    {p.month ? `ماه ${p.month} · ` : ""}
                    کد پیگیری: <span dir="ltr">{p.refId ?? "—"}</span> ·{" "}
                    {new Date(p.createdAt).toLocaleDateString("fa-IR")}
                    <span className={`mr-2 inline-block rounded-full px-3 py-1 text-[11px] font-bold ${st.className}`}>
                      {st.label}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <ActionButtons
                    approve={async (id: string) => verifyPayment(id, true)}
                    reject={async (id: string) => verifyPayment(id, false)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* رزروها */}
      <section>
        <h2 className="text-xl font-bold text-cream">رزروهای کلاس (تأیید / لغو)</h2>
        <div className="mt-4 space-y-3">
          {bookings.length === 0 && (
            <p className="rounded-3xl bg-navy-800 p-6 text-center text-plum/70">
              هنوز رزروی ثبت نشده است.
            </p>
          )}
          {bookings.map((b) => {
            const st = BOOKING_STATUS_FA[b.status] ?? { label: b.status, className: "bg-plum/20 text-plum" };
            return (
              <div
                key={b.id}
                className="flex flex-col gap-3 card-surface p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-base font-bold text-cream">
                    {b.user?.name ?? "ورزشکار"} — {b.class?.title ?? "کلاس حذف‌شده"}
                  </p>
                  <p className="mt-1 text-xs text-plum/80">
                    {new Date(b.createdAt).toLocaleDateString("fa-IR")}
                    <span className={`mr-2 inline-block rounded-full px-3 py-1 text-[11px] font-bold ${st.className}`}>
                      {st.label}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <ActionButtons
                    bookingId={b.id}
                    approve={async (id) => updateBookingStatus(id, "CONFIRMED")}
                    reject={async (id) => updateBookingStatus(id, "CANCELLED")}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
    );
  } catch (e) {
    __debugError =
      (e instanceof Error ? `${e.message}\n${e.stack ?? ""}` : String(e));
  }
  if (__debugError) {
    return (
      <pre dir="ltr" className="whitespace-pre-wrap bg-navy-800 p-6 text-xs text-crimson-light">
        {__debugError}
      </pre>
    );
  }
  return __content;
}

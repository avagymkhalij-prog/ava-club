import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/server-session";
import { isAdminUser } from "@/lib/admin-auth";
import { verifyPayment } from "@/app/admin/actions";
import { currentJalaliMonthKey } from "@/lib/persian-month";
import PaymentTracker, { type TrackerRow } from "./PaymentTracker";
import { exportPaymentsCsv } from "../export-actions";
import CsvExportButton from "../CsvExportButton";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!(await isAdminUser(session))) redirect("/dashboard?admin=0");

  const monthKey = currentJalaliMonthKey();

  const [payments, paidAgg, paidCount, pendingCount] = await Promise.all([
    prisma.payment
      .findMany({
        include: {
          user: { select: { name: true, nationalId: true, phone: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      })
      .catch(() => []),
    prisma.payment
      .aggregate({ where: { status: "PAID", month: monthKey }, _sum: { amount: true } })
      .catch(() => null),
    prisma.payment
      .count({ where: { status: "PAID", month: monthKey } })
      .catch(() => 0),
    prisma.payment
      .count({ where: { status: "PENDING" } })
      .catch(() => 0),
  ]);

  const rows: TrackerRow[] = payments.map((p) => ({
    id: p.id,
    athleteName: p.user?.name ?? "",
    nationalId: p.user?.nationalId ?? "",
    phone: p.user?.phone ?? null,
    monthLabel: p.monthLabel ?? p.month,
    amount: p.amount,
    method: p.method,
    status: p.status,
    refId: p.refId,
    receiptCode: p.receiptCode,
    createdAt: p.createdAt.toISOString(),
    paidAt: p.paidAt ? p.paidAt.toISOString() : null,
  }));

  const summary = [
    {
      label: "درآمد تأییدشده این ماه",
      value: `${(paidAgg?._sum.amount ?? 0).toLocaleString("fa-IR")} تومان`,
      className: "bg-turquoise text-navy-900",
    },
    {
      label: "پرداخت‌های موفق این ماه",
      value: paidCount.toLocaleString("fa-IR"),
      className: "bg-turquoise/15 text-turquoise-light",
    },
    {
      label: "رسیدهای در انتظار بررسی",
      value: pendingCount.toLocaleString("fa-IR"),
      className: "bg-crimson/20 text-crimson-light",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-cream">ردیاب پرداخت‌ها</h1>
          <CsvExportButton exportAction={exportPaymentsCsv} />
        </div>
        <p className="mt-1 text-sm text-plum">
          همه پرداخت‌های آنلاین (زرین‌پال) و رسیدهای دستی در یک نگاه.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summary.map((s) => (
          <article
            key={s.label}
            className={`rounded-3xl border border-navy-800 p-5 shadow-soft ${s.className}`}
          >
            <p className="text-xs font-medium opacity-80">{s.label}</p>
            <p className="mt-2 break-anywhere text-xl font-bold" dir="ltr">
              {s.value}
            </p>
          </article>
        ))}
      </div>

      <PaymentTracker rows={rows} onVerify={verifyPayment} />
    </div>
  );
}

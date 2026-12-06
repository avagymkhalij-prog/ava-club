import { prisma } from "@/lib/prisma";
import { verifyPayment } from "@/app/admin/actions";
import VerifyPaymentButton from "./VerifyPaymentButton";

export const dynamic = "force-dynamic";

function toFaDate(d: Date) {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  PAID: {
    label: "پرداخت شده",
    className: "bg-turquoise/20 text-turquoise-light border border-turquoise/40",
  },
  PENDING: {
    label: "در انتظار تایید",
    className: "border border-turquoise/50 text-turquoise-light bg-amber-400/10",
  },
  UNPAID: {
    label: "پرداخت نشده",
    className: "bg-crimson text-cream",
  },
  FAILED: {
    label: "ناموفق",
    className: "bg-crimson/25 text-crimson-light",
  },
  REFUNDED: {
    label: "بازگشت داده شده",
    className: "bg-plum/10 text-plum",
  },
};

export default async function AdminPaymentsPage() {
  const payments = await prisma.payment
    .findMany({
      include: { user: { select: { name: true, phone: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    })
    .catch(() => []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-cream">مدیریت پرداخت‌ها</h1>
        <p className="mt-1 text-sm text-plum">
          رسیدهای حضوری ثبت‌شده توسط ورزشکاران را بررسی و تأیید کنید.
        </p>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-navy-800 bg-navy-800 shadow-soft">
        <table className="w-full text-right text-sm">
          <thead className="bg-navy-900 text-cream">
            <tr>
              <th className="p-4 font-bold">ورزشکار</th>
              <th className="p-4 font-bold">ماه</th>
              <th className="p-4 font-bold">مبلغ</th>
              <th className="p-4 font-bold">وضعیت</th>
              <th className="p-4 font-bold">کد رسید</th>
              <th className="p-4 font-bold">تاریخ</th>
              <th className="p-4"></th>
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-plum/70">
                  هنوز هیچ پرداختی ثبت نشده است.
                </td>
              </tr>
            )}
            {payments.map((p) => {
              const status = STATUS_STYLES[p.status] ?? {
                label: p.status,
                className: "bg-plum/10 text-plum",
              };
              const pendingVerification =
                p.status === "PENDING" && Boolean(p.refId);

              return (
                <tr
                  key={p.id}
                  className="border-t border-navy transition hover:bg-navy-900/50"
                >
                  <td className="p-4">
                    <p className="font-semibold text-cream">
                      {p.user?.name ?? "بدون نام"}
                    </p>
                    <p dir="ltr" className="text-xs text-plum/70">
                      {p.user?.phone}
                    </p>
                  </td>
                  <td className="p-4 text-plum">{p.month ?? "—"}</td>
                  <td className="p-4 font-semibold text-cream" dir="ltr">
                    {p.amount.toLocaleString("fa-IR")} تومان
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${status.className}`}
                    >
                      {status.label}
                    </span>
                  </td>
                  <td className="p-4" dir="ltr">
                    {p.refId ? (
                      <span className="rounded-lg bg-navy-900 px-2 py-1 text-xs text-turquoise-light">
                        {p.refId}
                      </span>
                    ) : (
                      <span className="text-plum/50">—</span>
                    )}
                  </td>
                  <td className="p-4 text-plum/70">{toFaDate(p.createdAt)}</td>
                  <td className="p-4">
                    {pendingVerification && (
                      <VerifyPaymentButton paymentId={p.id} onVerify={verifyPayment} />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/server-session";
import { isCodeAdminUser } from "@/lib/admin-auth";
import { currentJalaliMonthKey, FA_MONTHS } from "@/lib/persian-month";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";

type Row = {
  name: string;
  nationalId: string;
  className: string;
  trainerName: string;
  time: string;
  amount: number;
  refId: string;
  paid: boolean;
};

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams?: { month?: string };
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  // Exclusive to the secret admin-access-code session (کد اختصاصی مدیر).
  if (!(await isCodeAdminUser(session))) redirect("/dashboard?admin=0");

  const monthKey = searchParams?.month || currentJalaliMonthKey();

  const [bookings, payments] = await Promise.all([
    prisma.booking
      .findMany({
        where: { status: { not: "CANCELLED" } },
        include: {
          user: { select: { id: true, name: true, nationalId: true } },
          class: {
            select: {
              title: true,
              trainerName: true,
              dayType: true,
              startTime: true,
              endTime: true,
            },
          },
        },
        orderBy: [{ class: { title: "asc" } }],
      })
      .catch(() => []),
    prisma.payment
      .findMany({
        where: { month: monthKey },
        select: { userId: true, amount: true, status: true, refId: true, receiptCode: true },
      })
      .catch(() => []),
  ]);

  // Sum of PAID amounts per user for the selected month.
  const paidByUser = new Map<string, { amount: number; refId: string }>();
  for (const p of payments) {
    if (p.status !== "PAID") continue;
    const cur = paidByUser.get(p.userId) ?? { amount: 0, refId: "" };
    cur.amount += p.amount;
    cur.refId = p.refId || p.receiptCode || cur.refId;
    paidByUser.set(p.userId, cur);
  }
  const rows: Row[] = bookings.map((b) => {
    const paid = paidByUser.get(b.userId ?? "");
    return {
      name: b.user?.name ?? "بدون نام",
      nationalId: b.user?.nationalId ?? "",
      className: b.class?.title ?? "کلاس حذف‌شده",
      trainerName: b.class?.trainerName || "تعیین نشده",
      time: `${b.class?.dayType ?? ""} ${b.class?.startTime ?? ""}${b.class?.endTime ? `–${b.class.endTime}` : ""
        }`,
      amount: paid?.amount ?? 0,
      refId: paid?.refId ?? "—",
      paid: Boolean(paid),
    };
  });

  // Sort: paid first, then by class title.
  rows.sort((a, b) => Number(b.paid) - Number(a.paid) || a.className.localeCompare(b.className, "fa"));

  const paidRows = rows.filter((r) => r.paid);
  const unpaidRows = rows.filter((r) => !r.paid);

  function table(list: Row[], emptyMsg: string) {
    return (
      <div className="overflow-x-auto card-surface print:shadow-none">
        <table className="w-full text-right text-sm">
          <thead className="bg-navy-900 text-cream print:bg-gray-200 print:text-black">
            <tr>
              <th className="p-3 font-bold">ورزشکار</th>
              <th className="p-3 font-bold">کد ملی</th>
              <th className="p-3 font-bold">کلاس</th>
              <th className="p-3 font-bold">مربی</th>
              <th className="p-3 font-bold">تایم کلاس</th>
              <th className="p-3 font-bold">واریزی (تومان)</th>
              <th className="p-3 font-bold">رسید</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-plum/70">
                  {emptyMsg}
                </td>
              </tr>
            )}
            {list.map((r, i) => (
              <tr key={`${r.nationalId}-${i}`} className="border-t border-navy print:border-gray-300">
                <td className="p-3 font-semibold text-cream print:text-black">{r.name}</td>
                <td className="p-3 text-plum print:text-black" dir="ltr">{r.nationalId}</td>
                <td className="p-3 text-cream print:text-black">{r.className}</td>
                <td className="p-3 text-plum print:text-black">{r.trainerName}</td>
                <td className="p-3 text-plum/80 print:text-black">{r.time}</td>
                <td className="p-3 font-bold text-turquoise-light print:text-black" dir="ltr">
                  {r.amount.toLocaleString("fa-IR")}
                </td>
                <td className="p-3 text-plum/80 print:text-black" dir="ltr">{r.refId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const monthLabel = (() => {
    const [y, m] = monthKey.split("-");
    const idx = (Number(m) || 1) - 1;
    return `${FA_MONTHS[idx] ?? ""} ${y ?? ""}`;
  })();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:block">
        <div>
          <h1 className="text-2xl font-bold text-cream print:text-black">
            گزارش شهریه — {monthLabel}
          </h1>
          <p className="mt-1 text-sm text-plum">
            تفکیک پرداخت‌کنندگان و نپرداخت‌کنندگان به تفکیک مربی، کلاس و تایم.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <form method="get" className="flex items-center gap-2">
            <input
              name="month"
              defaultValue={monthKey}
              placeholder="1404-09"
              dir="ltr"
              className="min-h-11 w-32 rounded-xl border border-navy bg-navy-900 px-3 text-sm text-cream"
            />
            <button
              type="submit"
              className="min-h-11 rounded-xl bg-turquoise/15 px-4 text-sm font-bold text-turquoise-light"
            >
              نمایش
            </button>
          </form>
          <PrintButton />
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-turquoise-light print:text-black">
          پرداخت کرده‌اند ({paidRows.length.toLocaleString("fa-IR")} نفر)
        </h2>
        {table(paidRows, "در این ماه کسی شهریه پرداخت نکرده است.")}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-crimson-light print:text-black">
          پرداخت نکرده‌اند ({unpaidRows.length.toLocaleString("fa-IR")} نفر)
        </h2>
        {table(unpaidRows, "همه ورزشکاران شهریه این ماه را پرداخت کرده‌اند یا رزروی نیست.")}
      </section>
    </div>
  );
}

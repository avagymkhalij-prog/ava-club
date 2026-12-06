import { prisma } from "@/lib/prisma";
import { currentMonthKey } from "@/app/dashboard/actions";
import { recordAttendance } from "@/app/admin/actions";
import AttendanceToggleButton from "./AttendanceToggleButton";

export const dynamic = "force-dynamic";

const FA_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

function monthLabel(monthKey: string): string {
  const m = Number(monthKey.split("-")[1] ?? "1");
  return `${FA_MONTHS[(m - 1) % 12] ?? ""} ${monthKey.split("-")[0] ?? ""}`;
}

export default async function AdminAttendancePage() {
  const monthKey = currentMonthKey();

  // Athletes with at least one booking, plus their attendance record for the
  // current month (if any). Empty DB → empty list, no crash.
  const [bookings, attendanceRows] = await Promise.all([
    prisma.booking
      .findMany({
        where: { status: { not: "CANCELLED" } },
        include: { user: { select: { id: true, name: true, phone: true } } },
        orderBy: { createdAt: "desc" },
      })
      .catch(() => []),
    prisma.attendance
      .findMany({ where: { month: monthKey } })
      .catch(() => []),
  ]);

  const attendanceMap = new Map(
    attendanceRows.map((a) => [a.userId, a.status])
  );

  // One row per athlete (dedupe multiple bookings)
  const athletes = new Map<
    string,
    { id: string; name: string; phone: string }
  >();
  for (const b of bookings) {
    if (!athletes.has(b.userId)) athletes.set(b.userId, b.user);
  }
  const athleteList = Array.from(athletes.values()).filter(
    (u) => u && u.id
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-cream">ثبت حضور ماهانه</h1>
        <p className="mt-1 text-sm text-plum">
          حضور یا غیبت ورزشکاران را برای ماه جاری ({monthLabel(monthKey)})
          ثبت کنید تا در داشبورد آن‌ها نمایش داده شود.
        </p>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-navy-800 bg-navy-800 shadow-soft">
        <table className="w-full text-right text-sm">
          <thead className="bg-navy-900 text-cream">
            <tr>
              <th className="p-4 font-bold">ورزشکار</th>
              <th className="p-4 font-bold">ماه</th>
              <th className="p-4 font-bold">وضعیت فعلی</th>
              <th className="p-4"></th>
            </tr>
          </thead>
          <tbody>
            {athleteList.length === 0 && (
              <tr>
                <td colSpan={4} className="p-8 text-center text-plum/70">
                  هنوز ورزشکاری ثبت‌نام نکرده است.
                </td>
              </tr>
            )}
            {athleteList.map((u) => {
              const status = attendanceMap.get(u.id) ?? null;
              return (
                <tr
                  key={u.id}
                  className="border-t border-navy transition hover:bg-navy-900/50"
                >
                  <td className="p-4">
                    <p className="font-semibold text-cream">{u.name}</p>
                    <p dir="ltr" className="text-xs text-plum/70">
                      {u.phone}
                    </p>
                  </td>
                  <td className="p-4 text-plum">{monthLabel(monthKey)}</td>
                  <td className="p-4">
                    {status === "PRESENT" ? (
                      <span className="rounded-full bg-turquoise/20 px-3 py-1 text-xs font-bold text-turquoise-light">
                        حاضر
                      </span>
                    ) : status === "ABSENT" ? (
                      <span className="rounded-full bg-crimson/25 px-3 py-1 text-xs font-bold text-crimson-light">
                        غایب
                      </span>
                    ) : (
                      <span className="rounded-full bg-plum/10 px-3 py-1 text-xs font-bold text-plum">
                        ثبت نشده
                      </span>
                    )}
                  </td>
                  <td className="p-4">
                    <AttendanceToggleButton
                      userId={u.id}
                      month={monthKey}
                      present={status === "PRESENT"}
                      onToggle={recordAttendance}
                    />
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

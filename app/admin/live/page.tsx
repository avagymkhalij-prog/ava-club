import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/server-session";
import { isCodeAdminUser } from "@/lib/admin-auth";
import {
  tehranDateKey,
  tehranTime,
  tehranDayOfWeek,
  slotPhase,
  DAY_LABELS_FA,
} from "@/lib/tehran";
import { moveStudent, removeStudent, markDailyAttendance } from "../student-actions";
import LiveClassCard from "./LiveClassCard";

export const dynamic = "force-dynamic";

export default async function AdminLivePage({
  searchParams,
}: {
  searchParams?: { classId?: string };
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  // Exclusive to the secret admin-access-code session (کد اختصاصی مدیر).
  if (!(await isCodeAdminUser(session))) redirect("/dashboard?admin=0");

  const now = tehranTime();
  const dow = tehranDayOfWeek();

  const [slots, allClasses] = await Promise.all([
    prisma.scheduleSlot
      .findMany({
        where: { dayOfWeek: dow },
        orderBy: { startTime: "asc" },
        include: { gymClass: { select: { id: true } } },
      })
      .catch(() => []),
    prisma.class.findMany({ orderBy: { title: "asc" } }).catch(() => []),
  ]);

  // Slots that belong to today's timetable, classified by phase.
  const enriched = slots.map((s) => ({
    id: s.id,
    classId: s.classId ?? s.gymClass?.id ?? "",
    classTitle: s.classTitle,
    trainerName: s.trainerName,
    startTime: s.startTime,
    endTime: s.endTime,
    phase: slotPhase(s.startTime, s.endTime || s.startTime, now),
  }));

  const running = enriched.filter((s) => s.phase === "running");
  const doneToday = enriched.filter((s) => s.phase === "done");
  const upcoming = enriched.filter((s) => s.phase === "upcoming");

  // Selected class = ?classId or the first running one (fallback: first today).
  const selectedClassId =
    searchParams?.classId ??
    running[0]?.classId ??
    doneToday[0]?.classId ??
    upcoming[0]?.classId ??
    allClasses[0]?.id ??
    "";

  // Roster for the selected class + today's attendance + payment status.
  const [bookings, todayAttendance, monthPayments] = await Promise.all([
    prisma.booking
      .findMany({
        where: { classId: selectedClassId, status: { not: "CANCELLED" } },
        include: { user: { select: { id: true, name: true, phone: true } } },
        orderBy: { createdAt: "asc" },
      })
      .catch(() => []),
    prisma.dailyAttendance
      .findMany({ where: { classId: selectedClassId, date: tehranDateKey() } })
      .catch(() => []),
    prisma.payment
      .findMany({
        where: { status: "PAID" },
        select: { userId: true, month: true },
        orderBy: { createdAt: "desc" },
      })
      .catch(() => []),
  ]);

  const attendanceMap = new Map(todayAttendance.map((a) => [a.userId, a.status]));
  // paidUserIds = athletes whose CURRENT jalali month payment is PAID.
  const paidThisMonth = new Set(
    monthPayments.filter((p) => p.month).map((p) => `${p.userId}::${p.month}`)
  );
  const currentMonthKey = new Intl.DateTimeFormat("en-u-ca-persian", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
  })
    .formatToParts(new Date())
    .reduce((acc, p) => (p.type === "year" || p.type === "month" ? acc + p.value : acc), "");

  const roster = bookings.map((b) => ({
    bookingId: b.id,
    userId: b.user?.id ?? "",
    name: b.user?.name ?? "بدون نام",
    phone: b.user?.phone ?? "",
    attendance: attendanceMap.get(b.user?.id ?? "") ?? null,
    paidThisMonth: paidThisMonth.has(`${b.userId}::${currentMonthKey}`),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-cream">کلاس در حال برگزاری</h1>
        <p className="mt-1 text-sm text-plum">
          {DAY_LABELS_FA[dow]} · ساعت فعلی <span dir="ltr">{now}</span> — کلاس را
          انتخاب کنید و حضور و غیاب ورزشکاران را ثبت کنید.
        </p>
      </div>

      {/* Today's timetable strips */}
      {enriched.length === 0 ? (
        <p className="rounded-3xl bg-navy-800 p-8 text-center text-plum">
          برای {DAY_LABELS_FA[dow]} هیچ تایمی در برنامه هفتگی ثبت نشده است.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {[
            { title: "در حال برگزاری", items: running, tone: "running" },
            { title: "برگزارشده امروز", items: doneToday, tone: "done" },
            { title: "بعدی امروز", items: upcoming, tone: "upcoming" },
          ]
            .filter((g) => g.items.length > 0)
            .map((g) => (
              <section key={g.title} className="card-surface p-4">
                <h2 className="mb-2 text-sm font-bold text-turquoise-light">
                  {g.title}
                </h2>
                <ul className="space-y-2">
                  {g.items.map((s) => (
                    <li key={s.id}>
                      <a
                        href={`/admin/live?classId=${encodeURIComponent(s.classId)}`}
                        className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition hover:bg-navy-900 ${s.classId === selectedClassId
                          ? "border-turquoise bg-navy-900"
                          : "border-navy"
                          }`}
                      >
                        <span className="font-bold text-cream">{s.classTitle}</span>
                        <span className="text-xs text-plum" dir="ltr">
                          {s.startTime}–{s.endTime}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
        </div>
      )}

      {/* Roster + attendance */}
      {selectedClassId && (
        <LiveClassCard
          classId={selectedClassId}
          classTitle={
            allClasses.find((c) => c.id === selectedClassId)?.title ?? "کلاس"
          }
          roster={roster}
          allClasses={allClasses.map((c) => ({ id: c.id, title: c.title }))}
          onMark={markDailyAttendance}
          onMove={moveStudent}
          onRemove={removeStudent}
        />
      )}
    </div>
  );
}

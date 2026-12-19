import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/server-session";
import { isAdminUser } from "@/lib/admin-auth";
import AdminTabs, {
  type AdminAthlete,
  type AdminBooking,
  type AdminPayment,
} from "./AdminTabs";
import {
  Users,
  CreditCard,
  Activity,
  Calendar,
  ArrowLeft,
} from "lucide-react";
import { RevenueChart, BookingsByClassChart } from "./Charts";
import AnnouncementEditor from "./AnnouncementEditor";
import { getActiveAnnouncement } from "@/lib/announcement";
import { saveAnnouncement } from "./content-actions";

export const dynamic = "force-dynamic";

function toFa(n: number) {
  return n.toLocaleString("fa-IR");
}

// Persian month names for the revenue chart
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

function jalaliMonthKey(d: Date) {
  // Gregorian month index is a reasonable approximation for grouping; names shown in Persian.
  const gy = d.getFullYear();
  const gm = d.getMonth();
  // Approximate Jalali conversion of month index for naming
  return { key: `${gy}-${gm}`, label: FA_MONTHS[gm], sort: gy * 12 + gm };
}

export default async function AdminOverviewPage() {
  const session = await getSession();

  if (!session?.id) {
    redirect("/login");
  }
  if (!(await isAdminUser(session))) {
    redirect("/dashboard?admin=0");
  }

  const now = new Date();
  const sixMonthsAgo = new Date(now);
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    revenueAgg,
    activeMemberships,
    totalBookings,
    paidPayments,
    classes,
    bookingsByClassRaw,
    recentBookings,
  ] = await Promise.all([
    prisma.user.count().catch(() => 0),
    prisma.payment
      .aggregate({
        where: { status: "PAID" },
        _sum: { amount: true },
      })
      .catch(() => null),
    prisma.membership.count({ where: { status: "ACTIVE" } }).catch(() => 0),
    prisma.booking.count().catch(() => 0),
    prisma.payment
      .findMany({
        where: { status: "PAID", createdAt: { gte: sixMonthsAgo } },
        select: { amount: true, createdAt: true },
      })
      .catch(() => []),
    prisma.class.findMany({ select: { id: true, title: true } }).catch(() => []),
    prisma.booking
      .groupBy({
        by: ["classId"],
        _count: { classId: true },
        orderBy: { _count: { classId: "desc" } },
      })
      .catch(() => []),
    prisma.booking
      .findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          user: { select: { name: true, phone: true } },
          class: { select: { title: true } },
        },
      })
      .catch(() => []),
  ]);

  if (!totalUsers) {
    // DB unreachable / schema mismatch — clean error state instead of a crash.
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-cream">داشبورد مدیریت</h1>
        <p className="rounded-3xl border border-crimson/40 bg-crimson/10 p-6 text-sm leading-7 text-crimson-light">
          خطا در خواندن داده‌ها از پایگاه داده. لطفاً اتصال D1 را بررسی کنید و
          صفحه را دوباره بارگذاری کنید.
        </p>
      </div>
    );
  }

  const totalRevenue = revenueAgg?._sum.amount ?? 0;

  // ---- Tab data: athletes / bookings / payments (all defensively loaded) ----
  const [tabAthletes, tabBookings, tabPayments] = await Promise.all([
    prisma.user
      .findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, name: true, nationalId: true, createdAt: true },
      })
      .catch(() => []),
    prisma.booking
      .findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        include: {
          user: { select: { name: true } },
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
      })
      .catch(() => []),
    prisma.payment
      .findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { user: { select: { name: true } } },
      })
      .catch(() => []),
  ]);

  const athletes: AdminAthlete[] = tabAthletes.map((u) => ({
    id: u.id,
    name: u.name,
    nationalId: u.nationalId,
    createdAt: u.createdAt.toISOString(),
  }));
  const bookings: AdminBooking[] = tabBookings.map((b) => ({
    id: b.id,
    status: b.status,
    createdAt: b.createdAt.toISOString(),
    athleteName: b.user?.name ?? null,
    classTitle: b.class?.title ?? null,
    trainerName: b.class?.trainerName ?? null,
    dayType: b.class?.dayType ?? null,
    startTime: b.class?.startTime ?? null,
    endTime: b.class?.endTime ?? null,
  }));
  const payments: AdminPayment[] = tabPayments.map((p) => ({
    id: p.id,
    amount: p.amount,
    status: p.status,
    refId: p.refId,
    month: p.month,
    createdAt: p.createdAt.toISOString(),
    athleteName: p.user?.name ?? null,
  }));

  // ---- Revenue grouped by month (last 6 months, zero-filled) ----
  const revenueByMonth = new Map<string, { label: string; sort: number; revenue: number }>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now);
    d.setMonth(d.getMonth() - i);
    const { key, label, sort } = jalaliMonthKey(d);
    revenueByMonth.set(key, { label, sort, revenue: 0 });
  }
  for (const p of paidPayments) {
    const { key } = jalaliMonthKey(p.createdAt);
    const bucket = revenueByMonth.get(key);
    if (bucket) bucket.revenue += p.amount;
  }
  const revenueData = Array.from(revenueByMonth.values())
    .sort((a, b) => a.sort - b.sort)
    .map(({ label, revenue }) => ({ month: label, revenue }));

  // ---- Bookings grouped by class ----
  const classTitleMap = new Map(classes.map((c) => [c.id, c.title]));
  const bookingsData = bookingsByClassRaw.slice(0, 8).map((row) => ({
    title: classTitleMap.get(row.classId) ?? "کلاس حذف‌شده",
    count: row._count.classId,
  }));

  const stats = [
    {
      label: "کاربران",
      value: toFa(totalUsers),
      hint: "کاربر ثبت‌نام‌شده",
      icon: Users,
      iconWrap: "bg-turquoise/15 text-turquoise-light",
    },
    {
      label: "درآمد کل",
      value: `${toFa(totalRevenue)} تومان`,
      hint: "مجموع پرداخت‌های موفق",
      icon: CreditCard,
      iconWrap: "bg-crimson text-white",
    },
    {
      label: "عضویت‌های فعال",
      value: toFa(activeMemberships),
      hint: "اشتراک جاری اعضا",
      icon: Activity,
      iconWrap: "bg-turquoise/15 text-turquoise",
    },
    {
      label: "رزروها",
      value: toFa(totalBookings),
      hint: "کل رزروهای ثبت‌شده",
      icon: Calendar,
      iconWrap: "bg-turquoise/15 text-turquoise-light",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-cream">داشبورد مدیریت</h1>
        <p className="mt-1 text-sm text-plum">
          نمای کلی وضعیت باشگاه در یک نگاه.
        </p>
      </div>

      {/* Club announcement editor */}
      <AnnouncementEditor
        currentText={(await getActiveAnnouncement())?.text ?? ""}
        onSave={saveAnnouncement}
      />

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <article
            key={s.label}
            className="card-surface p-6 transition duration-300 hover:-translate-y-1 hover:border-turquoise/50"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-plum">{s.label}</p>
                <p className="mt-2 text-2xl font-bold text-cream">{s.value}</p>
              </div>
              <span
                className={`rounded-2xl p-3 ${s.iconWrap}`}
                aria-hidden="true"
              >
                <s.icon className="h-6 w-6" />
              </span>
            </div>
            <p className="mt-4 text-xs text-plum/70">{s.hint}</p>
          </article>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="card-surface p-6">
          <h2 className="mb-4 text-lg font-bold text-cream">درآمد ۶ ماه گذشته</h2>
          {revenueData.some((d) => d.revenue > 0) ? (
            <RevenueChart data={revenueData} />
          ) : (
            <div className="flex h-72 items-center justify-center text-sm text-plum/70">
              هنوز پرداختی در این بازه ثبت نشده است.
            </div>
          )}
        </section>

        <section className="card-surface p-6">
          <h2 className="mb-4 text-lg font-bold text-cream">محبوب‌ترین کلاس‌ها (بر اساس رزرو)</h2>
          {bookingsData.length > 0 ? (
            <BookingsByClassChart data={bookingsData} />
          ) : (
            <div className="flex h-72 items-center justify-center text-sm text-plum/70">
              هنوز رزروی ثبت نشده است.
            </div>
          )}
        </section>
      </div>

      {/* Tabbed lists: ورزشکاران / رزروها / شهریه‌ها */}
      <AdminTabs athletes={athletes} bookings={bookings} payments={payments} />

      {/* Recent bookings table */}
      <section className="card-surface p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-cream">آخرین رزروها</h2>
          <Link
            href="/admin/bookings"
            className="flex items-center gap-1 rounded-full bg-turquoise/15 px-4 py-2 text-sm font-medium text-turquoise-light transition hover:bg-turquoise/25"
          >
            مشاهده همه
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <p className="py-8 text-center text-sm text-plum/70">هنوز رزروی ثبت نشده است.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-navy text-xs text-plum/70">
                  <th className="px-3 py-3 font-medium">کاربر</th>
                  <th className="px-3 py-3 font-medium">کلاس</th>
                  <th className="px-3 py-3 font-medium">وضعیت</th>
                  <th className="px-3 py-3 font-medium">تاریخ</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((b) => (
                  <tr
                    key={b.id}
                    className="border-b border-navy-800 last:border-0 hover:bg-navy-900/50"
                  >
                    <td className="px-3 py-3 font-medium text-plum">
                      {b.user?.name ?? "کاربر"}
                      <span className="mr-2 text-xs text-plum/70" dir="ltr">
                        {b.user?.phone}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-plum/80">{b.class?.title}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${b.status === "CONFIRMED"
                          ? "bg-turquoise/15 text-turquoise-light"
                          : b.status === "PENDING"
                            ? "bg-crimson/20 text-crimson-light"
                            : b.status === "CANCELLED"
                              ? "bg-crimson text-white"
                              : "bg-turquoise/15 text-turquoise-light"
                          }`}
                      >
                        {b.status === "PENDING"
                          ? "در انتظار"
                          : b.status === "CONFIRMED"
                            ? "تأییدشده"
                            : b.status === "CANCELLED"
                              ? "لغوشده"
                              : b.status === "ATTENDED"
                                ? "حاضر"
                                : "غایب"}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-plum">
                      {new Date(b.createdAt).toLocaleDateString("fa-IR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Quick actions */}
      <section className="card-surface p-6">
        <h2 className="text-lg font-bold text-cream">مدیریت محتوای سایت</h2>
        <p className="mt-1 text-sm text-plum">
          هر تغییری بلافاصله روی صفحه اصلی و پنل ورزشکاران نمایش داده می‌شود.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { href: "/admin/classes", label: "کلاس‌ها", desc: "افزودن، ویرایش و حذف کلاس‌ها" },
            { href: "/admin/schedule", label: "برنامه هفتگی (تایم‌ها)", desc: "مدیریت تایم‌های کلاس‌ها" },
            { href: "/admin/coaches", label: "مربیان", desc: "معرفی مربیان باشگاه" },
            { href: "/admin/athletes", label: "ورزشکاران و شهریه‌ها", desc: "رزروها و تأیید پرداخت‌ها" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col rounded-2xl border border-navy p-4 transition hover:bg-navy-900"
            >
              <span className="flex items-center justify-between text-base font-bold text-cream">
                {item.label}
                <ArrowLeft className="h-5 w-5 text-turquoise-light" aria-hidden />
              </span>
              <span className="mt-1 text-xs text-plum/70">{item.desc}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="card-surface p-6">
        <h2 className="text-lg font-bold text-cream">دسترسی سریع</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href="/admin/bookings"
            className="flex items-center justify-between rounded-2xl border border-navy p-4 transition hover:bg-navy-900"
          >
            <span className="text-sm font-bold text-cream">
              تأیید رزروهای در انتظار
            </span>
            <ArrowLeft className="h-5 w-5 text-turquoise-light" aria-hidden />
          </Link>
          <Link
            href="/admin/payments"
            className="flex items-center justify-between rounded-2xl border border-navy p-4 transition hover:bg-navy-900"
          >
            <span className="text-sm font-bold text-cream">تأیید پرداخت‌ها</span>
            <ArrowLeft className="h-5 w-5 text-turquoise-light" aria-hidden />
          </Link>
          <Link
            href="/admin/classes"
            className="flex items-center justify-between rounded-2xl border border-navy p-4 transition hover:bg-navy-900"
          >
            <span className="text-sm font-bold text-cream">مدیریت کلاس‌ها</span>
            <ArrowLeft className="h-5 w-5 text-turquoise-light" aria-hidden />
          </Link>
          <Link
            href="/admin#tab-athletes"
            className="flex items-center justify-between rounded-2xl border border-navy p-4 transition hover:bg-navy-900"
          >
            <span className="text-sm font-bold text-cream">مشاهده کاربران</span>
            <ArrowLeft className="h-5 w-5 text-turquoise-light" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}

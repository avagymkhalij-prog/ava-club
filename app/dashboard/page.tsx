import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import {
  User,
  CalendarCheck,
  CreditCard,
  Activity,
  BadgeCheck,
  Clock,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { currentMonthKey } from "./actions";
import PaymentReceiptForm from "./PaymentReceiptForm";

export const metadata: Metadata = {
  title: "داشبورد ورزشکار",
};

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

type PaymentBadge = {
  label: string;
  className: string;
};

function paymentBadge(status: string | null): PaymentBadge {
  switch (status) {
    case "PAID":
      return {
        label: "پرداخت شده",
        className: "bg-turquoise/20 text-turquoise-light border border-turquoise/40",
      };
    case "PENDING":
      return {
        label: "در انتظار تایید",
        className: "border border-turquoise/50 text-turquoise-light bg-amber-400/10",
      };
    default:
      return {
        label: "پرداخت نشده",
        className: "bg-crimson text-cream border border-crimson-light/40",
      };
  }
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  const monthKey = currentMonthKey();

  // Everything is loaded defensively — a brand-new athlete has no records yet.
  const [user, bookings, payments, memberships, attendances] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, phone: true },
    }).catch(() => null),
    prisma.booking
      .findMany({
        where: { userId, status: { not: "CANCELLED" } },
        include: { class: true },
        orderBy: { createdAt: "desc" },
      })
      .catch(() => []),
    prisma.payment
      .findMany({
        where: { userId, plan: "MONTHLY" },
        orderBy: { createdAt: "desc" },
        take: 12,
      })
      .catch(() => []),
    prisma.membership
      .findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 6,
      })
      .catch(() => []),
    prisma.attendance
      .findMany({
        where: { userId },
        orderBy: { month: "desc" },
        take: 12,
      })
      .catch(() => []),
  ]);

  const currentPayment =
    payments.find((p) => p.month === monthKey) ?? payments[0] ?? null;
  const activeMembership =
    memberships.find((m) => m.status === "ACTIVE") ?? memberships[0] ?? null;
  const badge = paymentBadge(currentPayment?.status ?? null);

  const bookingStatusLabels: Record<string, string> = {
    PENDING: "در انتظار تأیید",
    CONFIRMED: "تأیید شده",
    ATTENDED: "حاضر شده",
    NO_SHOW: "عدم حضور",
  };

  return (
    <main className="min-h-screen bg-navy">
      <section className="py-12">
        <div className="container-site space-y-8">
          {/* Header */}
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-3xl font-bold text-cream">
                سلام {user?.name ?? session.user.name ?? "عزیز"} 👋
              </h1>
              <p className="mt-2 text-plum">
                خلاصه وضعیت شما در باشگاه آوا
              </p>
            </div>
            <Link
              href="/dashboard/book"
              className="inline-flex items-center justify-center rounded-full bg-turquoise px-6 py-3 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light"
            >
              رزرو کلاس جدید
            </Link>
          </div>

          {/* Profile summary */}
          <section className="rounded-3xl border border-navy-800 bg-navy-800 p-6 shadow-soft">
            <div className="flex items-center gap-3">
              <span className="rounded-2xl bg-turquoise/15 p-3 text-turquoise-light" aria-hidden>
                <User className="h-6 w-6" />
              </span>
              <h2 className="text-lg font-bold text-cream">پروفایل من</h2>
            </div>
            <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-plum/70">نام و نام خانوادگی</dt>
                <dd className="mt-1 font-bold text-cream">
                  {user?.name ?? session.user.name ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-plum/70">شماره موبایل</dt>
                <dd className="mt-1 font-bold text-cream" dir="ltr">
                  {user?.phone ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-plum/70">وضعیت عضویت</dt>
                <dd className="mt-1">
                  {activeMembership ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-turquoise/20 px-3 py-1 text-xs font-bold text-turquoise-light">
                      <BadgeCheck className="h-4 w-4" aria-hidden />
                      عضویت فعال ({activeMembership.plan === "MONTHLY" ? "ماهانه" : activeMembership.plan})
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-plum/10 px-3 py-1 text-xs font-bold text-plum">
                      بدون عضویت فعال
                    </span>
                  )}
                </dd>
              </div>
            </dl>
            <Link
              href="/dashboard/profile"
              className="mt-5 inline-block text-sm font-medium text-turquoise-light transition hover:text-turquoise"
            >
              ویرایش پروفایل ←
            </Link>
          </section>

          {/* Booked classes */}
          <section>
            <div className="flex items-center gap-3">
              <span className="rounded-2xl bg-turquoise/15 p-3 text-turquoise-light" aria-hidden>
                <CalendarCheck className="h-6 w-6" />
              </span>
              <h2 className="text-lg font-bold text-cream">کلاس‌های من</h2>
            </div>

            {bookings.length === 0 ? (
              <div className="mt-4 rounded-3xl border border-navy-800 bg-navy-800 p-10 text-center shadow-soft">
                <span className="text-5xl" aria-hidden>
                  📅
                </span>
                <h3 className="mt-4 text-xl font-bold text-cream">
                  هنوز هیچ کلاسی رزرو نکرده‌اید
                </h3>
                <p className="mt-2 text-sm leading-7 text-plum">
                  از میان یوگا، کراس فیت، TRX، تکواندو و بقیه کلاس‌ها، سانس
                  مناسب خود را پیدا کنید و همین حالا رزرو کنید.
                </p>
                <Link
                  href="/dashboard/book"
                  className="mt-6 inline-flex items-center justify-center rounded-full bg-turquoise px-8 py-3 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light"
                >
                  مشاهده کلاس‌ها
                </Link>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {bookings.map((booking) => (
                  <article
                    key={booking.id}
                    className="rounded-3xl border border-navy-800 bg-navy-800 p-6 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-turquoise/50"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-lg font-bold text-cream">
                        کلاس {booking.class.title}
                      </h3>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          booking.status === "PENDING"
                            ? "bg-crimson/25 text-crimson-light"
                            : booking.status === "CONFIRMED"
                              ? "bg-turquoise/15 text-turquoise-light"
                              : "bg-plum/10 text-plum"
                        }`}
                      >
                        {bookingStatusLabels[booking.status] ?? booking.status}
                      </span>
                    </div>

                    <dl className="mt-4 space-y-2 text-sm text-plum">
                      <div className="flex items-center justify-between">
                        <dt className="text-plum/70">روزها</dt>
                        <dd className="font-semibold">{booking.class.dayType}</dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-plum/70">ساعت</dt>
                        <dd className="font-semibold" dir="ltr">
                          {booking.class.startTime} — {booking.class.endTime}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-plum/70">مربی</dt>
                        <dd className="font-semibold text-turquoise-light">
                          {booking.class.trainerName || "تعیین نشده"}
                        </dd>
                      </div>
                    </dl>

                    {booking.class.slug && (
                      <Link
                        href={`/classes/${booking.class.slug}`}
                        className="mt-5 flex h-10 w-full items-center justify-center rounded-full border border-turquoise/40 text-sm font-bold text-turquoise-light transition hover:bg-turquoise/10"
                      >
                        جزئیات کلاس
                      </Link>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Tuition / payment status */}
          <section className="rounded-3xl border border-navy-800 bg-navy-800 p-6 shadow-soft">
            <div className="flex items-center gap-3">
              <span className="rounded-2xl bg-crimson p-3 text-white" aria-hidden>
                <CreditCard className="h-6 w-6" />
              </span>
              <h2 className="text-lg font-bold text-cream">شهریه ماه جاری</h2>
            </div>

            <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-plum/70">ماه</p>
                <p className="mt-1 font-bold text-cream">{monthLabel(monthKey)}</p>
              </div>
              <div>
                <p className="text-sm text-plum/70">وضعیت پرداخت</p>
                <p
                  className={`mt-1 inline-block rounded-full px-4 py-1.5 text-sm font-bold ${badge.className}`}
                >
                  {badge.label}
                </p>
              </div>
              <div>
                <p className="text-sm text-plum/70">مبلغ ماهانه</p>
                <p className="mt-1 font-bold text-cream" dir="ltr">
                  {currentPayment
                    ? `${currentPayment.amount.toLocaleString("fa-IR")} تومان`
                    : "—"}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-6 text-plum/70">
              پرداخت به‌صورت حضوری در باشگاه انجام می‌شود. پس از پرداخت، کد یا
              شماره رسید را در کادر زیر ثبت کنید تا مدیر آن را تأیید کند.
            </p>

            <div className="mt-4">
              <PaymentReceiptForm
                disabled={currentPayment?.status === "PAID"}
                currentRefId={currentPayment?.refId ?? null}
              />
            </div>
          </section>

          {/* Attendance history */}
          <section className="rounded-3xl border border-navy-800 bg-navy-800 p-6 shadow-soft">
            <div className="flex items-center gap-3">
              <span className="rounded-2xl bg-turquoise/15 p-3 text-turquoise-light" aria-hidden>
                <Activity className="h-6 w-6" />
              </span>
              <h2 className="text-lg font-bold text-cream">سابقه حضور ماهانه</h2>
            </div>

            {attendances.length === 0 ? (
              <p className="mt-6 flex items-center gap-2 rounded-2xl bg-navy-900/60 p-4 text-sm text-plum/70">
                <Clock className="h-4 w-4" aria-hidden />
                هنوز سابقه حضوری ثبت نشده است. با اولین حضور در باشگاه، این
                بخش تکمیل می‌شود.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-navy">
                {attendances.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <span className="font-semibold text-cream">
                      {monthLabel(a.month)}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        a.status === "PRESENT"
                          ? "bg-turquoise/15 text-turquoise-light"
                          : a.status === "ABSENT"
                            ? "bg-crimson/25 text-crimson-light"
                            : "bg-plum/10 text-plum"
                      }`}
                    >
                      {a.status === "PRESENT"
                        ? "حاضر"
                        : a.status === "ABSENT"
                          ? "غایب"
                          : "در انتظار ثبت"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}

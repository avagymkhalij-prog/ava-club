import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/server-session";
import {
  User,
  CalendarCheck,
  CreditCard,
  Activity,
  BadgeCheck,
  Clock,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { currentMonthKey, monthLabel } from "@/lib/persian-month";
import PaymentReceiptForm from "./PaymentReceiptForm";
import CancelBookingButton from "./CancelBookingButton";
import SignOutButton from "./SignOutButton";

export const metadata: Metadata = {
  title: "داشبورد ورزشکار",
};

export const dynamic = "force-dynamic";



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
  const session = await getSession();

  if (!session?.id) {
    redirect("/login");
  }

  const userId = session.id;
  const monthKey = currentMonthKey();

  // Everything is loaded defensively — a brand-new athlete has no records yet.
  const [user, bookings, payments, memberships, attendances] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, phone: true, nationalId: true },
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
        orderBy: { startDate: "desc" },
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
          <div className="flex w-full flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="max-w-full">
              <h1 className="break-anywhere text-xl font-bold leading-relaxed text-cream sm:text-2xl md:text-3xl">
                درود بر بانوی ورزشکار : {" "}
                <span className="text-turquoise-light">
                  {user?.name ?? session.name ?? "عزیز"}
                </span>
              </h1>
              <p className="mt-2 text-plum">
                خلاصه وضعیت شما در باشگاه آوا
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
              <Link
                href="/dashboard/book"
                prefetch
                className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-turquoise px-6 py-3 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light sm:flex-none"
              >
                رزرو کلاس جدید
              </Link>
              <SignOutButton className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-crimson/40 px-6 py-3 text-sm font-bold text-crimson-light transition hover:bg-crimson/10 disabled:opacity-60 sm:flex-none" />
            </div>
          </div>

          <section className="overflow-hidden rounded-3xl border border-navy-800 bg-navy-800 p-5 shadow-soft sm:p-6">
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
                  {user?.name ?? session.name ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-plum/70">کد ملی</dt>
                <dd className="mt-1 font-bold text-cream" dir="ltr">
                  {user?.nationalId ?? session.nationalId ?? "—"}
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
              prefetch
              className="mt-5 inline-block text-sm font-medium text-turquoise-light transition hover:text-turquoise"
            >
              ویرایش پروفایل ←
            </Link>
          </section>

          {/* Booked classes */}
          <section>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="rounded-2xl bg-turquoise/15 p-3 text-turquoise-light" aria-hidden>
                  <CalendarCheck className="h-6 w-6" />
                </span>
                <h2 className="text-lg font-bold text-cream">کلاس‌های رزرو شده</h2>
              </div>
              <Link
                href="/dashboard/book"
                prefetch
                className="inline-flex items-center justify-center gap-1 self-start rounded-full bg-turquoise/15 px-5 py-2 text-sm font-medium text-turquoise-light transition hover:bg-turquoise/25 sm:self-auto"
              >
                مشاهده کلاس‌ها
              </Link>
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
                  prefetch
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
                        className={`rounded-full px-3 py-1 text-xs font-bold ${booking.status === "PENDING"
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

                    {booking.class.slug ? (
                      <div className="mt-5 grid grid-cols-2 gap-2">
                        <Link
                          href={`/classes/${booking.class.slug}`}
                          prefetch
                          className="flex h-10 items-center justify-center rounded-full border border-turquoise/40 text-sm font-bold text-turquoise-light transition hover:bg-turquoise/10"
                        >
                          جزئیات کلاس
                        </Link>
                        <CancelBookingButton bookingId={booking.id} />
                      </div>
                    ) : (
                      <div className="mt-5">
                        <CancelBookingButton bookingId={booking.id} />
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-navy-800 bg-navy-800 p-5 shadow-soft sm:p-6">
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
                <p className="mt-1 break-anywhere font-bold text-cream" dir="ltr">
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

          <section className="rounded-3xl border border-navy-800 bg-navy-800 p-5 shadow-soft sm:p-6">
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
                      className={`rounded-full px-3 py-1 text-xs font-bold ${a.status === "PRESENT"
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

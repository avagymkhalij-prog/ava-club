import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/server-session";
import {
  User,
  BadgeCheck,
  CalendarCheck,
  Dumbbell,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { currentMonthKey, monthLabel } from "@/lib/persian-month";
import { getZarinpalEnv } from "@/lib/zarinpal";
import AnnouncementBanner from "@/components/landing/AnnouncementBanner";
import { getActiveAnnouncement } from "@/lib/announcement";

/** Monthly tuition in Toman — matches app/api/payments/zarinpal/request. */
const MONTHLY_TUITION_TOMAN = 900_000;
import DashboardTabs from "./DashboardTabs";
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

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: { admin?: string };
}) {
  const session = await getSession();

  if (!session?.id) {
    redirect("/login");
  }

  // Non-admin who tried to open /admin lands here with ?admin=0 — show a
  // clear Persian notice instead of a confusing login redirect.
  const adminDenied = searchParams?.admin === "0";

  const userId = session.id;
  const monthKey = currentMonthKey();

  // Everything is loaded defensively (try/catch per query) — a brand-new
  // athlete has no records yet, and a D1 hiccup must never crash the page.
  const [user, bookings, payments, attendances, dailyAttendance, announcement] = await Promise.all([
    prisma.user
      .findUnique({
        where: { id: userId },
        select: {
          name: true,
          nationalId: true,
          fatherName: true,
          birthDate: true,
          issuePlace: true,
          job: true,
          phone: true,
          emergencyPhone: true,
          address: true,
          height: true,
          weight: true,
          howFound: true,
          sportsHistory: true,
          medicalHistory: true,
        },
      })
      .catch(() => null),
    prisma.booking
      .findMany({
        where: { userId, status: { not: "CANCELLED" } },
        include: {
          class: {
            select: {
              slug: true,
              title: true,
              dayType: true,
              trainerName: true,
              startTime: true,
              endTime: true,
            },
          },
        },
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
    prisma.attendance
      .findMany({
        where: { userId },
        orderBy: { month: "desc" },
        take: 12,
      })
      .catch(() => []),
    prisma.dailyAttendance
      .findMany({
        where: { userId },
        orderBy: [{ date: "desc" }],
        take: 30,
        include: { gymClass: { select: { title: true } } },
      })
      .catch(() => []),
    getActiveAnnouncement(),
  ]);

  const currentPayment =
    payments.find((p) => p.month === monthKey) ?? payments[0] ?? null;
  const badge = paymentBadge(currentPayment?.status ?? null);

  const activeBookings = bookings.filter((b) => b.status !== "CANCELLED");

  // Latest tracking/receipt code across ALL payments (online refId wins over
  // manual receipt code) — shown in the summary strip.
  const latestPayment = payments[0] ?? null;
  const latestTrackingCode =
    latestPayment?.refId || latestPayment?.receiptCode || null;

  return (
    <main className="min-h-screen bg-navy">
      <AnnouncementBanner text={announcement?.text ?? null} />
      {adminDenied && (
        <div className="container-site pt-6">
          <div className="rounded-2xl border border-crimson/40 bg-crimson/10 p-5 text-sm leading-7 text-crimson-light">
            <p className="font-bold">دسترسی به پنل مدیریت ندارید.</p>
            <p className="mt-1">
              این بخش فقط برای مدیر باشگاه است. اگر مدیر هستید، کد ملی شما باید
              در تنظیمات (ADMIN_NATIONAL_IDS) ثبت شده باشد یا نقش شما در سیستم
              «مدیر» باشد.
            </p>
          </div>
        </div>
      )}
      <section className="py-8 sm:py-12">
        <div className="container-site space-y-6">
          {/* ---------- Top athlete summary card ---------- */}
          <section className="overflow-hidden card-surface p-5 sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              {/* Greeting + identity badges */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <span
                    className="hidden shrink-0 rounded-2xl bg-turquoise/15 p-3 text-turquoise-light sm:block"
                    aria-hidden
                  >
                    <User className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h1 className="break-anywhere text-lg font-bold leading-relaxed text-cream sm:text-xl md:text-2xl">
                      درود بر بانوی ورزشکار : {" "}
                      <span className="text-turquoise-light">
                        {user?.name ?? session.name ?? "عزیز"}
                      </span>
                    </h1>
                    {/* کد ملی — read-only identity badge */}
                    <span
                      className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-navy bg-navy-900/60 px-3 py-1 text-xs text-plum"
                      dir="ltr"
                    >
                      <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-turquoise" aria-hidden />
                      <span className="truncate">
                        کد ملی: {user?.nationalId ?? session.nationalId ?? "—"}
                      </span>
                    </span>
                    <Link
                      href="/dashboard/profile"
                      prefetch
                      className="ms-2 text-xs text-turquoise-light transition hover:text-turquoise"
                    >
                      ویرایش پروفایل
                    </Link>
                  </div>
                </div>
              </div>

              {/* Quick actions */}
              <div className="grid w-full shrink-0 grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                <Link
                  href="/dashboard/book"
                  prefetch
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-turquoise px-5 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light active:scale-[0.98]"
                >
                  <CalendarCheck className="h-4 w-4" aria-hidden />
                  رزرو کلاس جدید
                </Link>
                <SignOutButton className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-crimson/40 px-5 text-sm font-bold text-crimson-light transition hover:bg-crimson/10 active:scale-[0.98] disabled:opacity-60" />
              </div>
            </div>

            {/* Compact 3-stat strip: bookings · tuition status · tracking code */}
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-navy pt-4 text-center">
              <div className="min-w-0">
                <p className="text-[11px] text-plum/70">کلاس‌های رزروشده</p>
                <p className="mt-0.5 font-bold text-cream">
                  {activeBookings.length.toLocaleString("fa-IR")}
                </p>
              </div>
              <div className="min-w-0 border-x border-navy">
                <p className="text-[11px] text-plum/70">شهریه ماه</p>
                <p
                  className={`mt-0.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                >
                  {badge.label}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-plum/70">کد پیگیری آخر</p>
                {latestTrackingCode ? (
                  <p
                    className="mt-0.5 truncate font-bold text-turquoise-light"
                    dir="ltr"
                    title={latestTrackingCode}
                  >
                    {latestTrackingCode}
                  </p>
                ) : (
                  <p className="mt-0.5 text-[11px] text-plum/60">—</p>
                )}
              </div>
            </div>
          </section>

          {/* ---------- Tabbed content ---------- */}
          <DashboardTabs
            profile={{
              name: user?.name ?? session.name ?? "",
              nationalId: user?.nationalId ?? session.nationalId ?? "",
              fatherName: user?.fatherName ?? "",
              birthDate: user?.birthDate ?? "",
              issuePlace: user?.issuePlace ?? "",
              job: user?.job ?? "",
              phone: user?.phone ?? "",
              emergencyPhone: user?.emergencyPhone ?? "",
              address: user?.address ?? "",
              height: user?.height ?? "",
              weight: user?.weight ?? "",
              howFound: user?.howFound ?? "",
              sportsHistory: user?.sportsHistory ?? "",
              medicalHistory: user?.medicalHistory ?? "",
            }}
            bookings={bookings.map((b) => ({
              id: b.id,
              status: b.status,
              classSlug: b.class?.slug ?? null,
              classTitle: b.class?.title ?? null,
              trainerName: b.class?.trainerName ?? null,
              dayType: b.class?.dayType ?? null,
              startTime: b.class?.startTime ?? null,
              endTime: b.class?.endTime ?? null,
            }))}
            attendance={attendances.map((a) => ({
              id: a.id,
              month: a.month,
              status: a.status,
              label: monthLabel(a.month),
            }))}
            dailyAttendance={dailyAttendance.map((d) => ({
              id: d.id,
              date: d.date,
              status: d.status,
              classTitle: d.gymClass?.title ?? null,
            }))}
            tuition={{
              monthLabel: monthLabel(monthKey),
              amountLabel:
                currentPayment && currentPayment.amount > 0
                  ? `${currentPayment.amount.toLocaleString("fa-IR")} تومان`
                  : `${MONTHLY_TUITION_TOMAN.toLocaleString("fa-IR")} تومان`,
              statusBadge: badge,
              receiptDisabled: currentPayment?.status === "PAID",
              currentRefId: currentPayment?.refId ?? null,
              currentReceiptCode: currentPayment?.receiptCode ?? null,
              onlineEnabled: getZarinpalEnv().merchantId !== "",
              payments: payments.map((p) => ({
                id: p.id,
                monthLabel: p.monthLabel,
                month: p.month,
                amount: p.amount,
                method: p.method,
                status: p.status,
                refId: p.refId,
                receiptCode: p.receiptCode,
                createdAt: p.createdAt.toISOString(),
              })),
            }}
          />

          {/* Desktop quick link to browse all classes */}
          <div className="hidden justify-center lg:flex">
            <Link
              href="/classes"
              prefetch
              className="inline-flex items-center gap-2 rounded-full border border-turquoise/40 px-6 py-2.5 text-sm font-bold text-turquoise-light transition hover:bg-navy-800"
            >
              <Dumbbell className="h-4 w-4" aria-hidden />
              مشاهده همه کلاس‌ها
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}



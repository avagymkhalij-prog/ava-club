import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Flower2,
  Dumbbell,
  Music,
  Feather,
  Sparkles,
  Anchor,
  Swords,
  Flame,
  Activity,
  Medal,
  HeartPulse,
  Shield,
  type LucideIcon,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { classesData } from "@/data/classesData";
import BookSessionButton from "./BookSessionButton";

export const dynamic = "force-dynamic";


// Icon per sport slug — visual identity for each class page
const SPORT_ICONS: Record<string, LucideIcon> = {
  yoga: Flower2,
  cx: Dumbbell,
  "body-rhythm": Music,
  "bunji-rhythm": Feather,
  gymnastics: Sparkles,
  trx: Anchor,
  "kung-fu-kickboxing": Swords,
  crossfit: Flame,
  aerobics: Activity,
  "aerobics-combo": Activity,
  taekwondo: Medal,
  "fitness-bodybuilding": HeartPulse,
  "karate-kyokushin": Shield,
};

type Props = {
  params: { slug: string };
};

/**
 * Normalize a URL slug before matching it in the DB or the static data:
 * - decodes percent-encoding (e.g. /classes/cx%20 stays "cx")
 * - trims whitespace and stray slashes
 * - lowercases so "CX" and "cx" resolve to the same record
 */
function normalizeSlug(raw: string): string {
  let slug = raw;
  try {
    slug = decodeURIComponent(raw);
  } catch {
    // keep the raw value if it contains an invalid percent sequence
  }
  return slug.trim().replace(/^\/+|\/+$/g, "").toLowerCase();
}

// Static fallback session shape so the detail page can render from
// data/classesData.ts when the DB has no rows (fresh local dev DB,
// missing D1 binding, or a seed that hasn't run yet).
type FallbackSession = {
  id: string;
  slug: string | null;
  title: string;
  description: string | null;
  dayType: string;
  startTime: string;
  trainerName: string;
  price: number;
};

function getStaticFallbackSessions(slug: string): FallbackSession[] {
  const sport = classesData.find((c) => c.slug.toLowerCase() === slug);
  if (!sport) return [];
  return sport.schedule.map((entry, i) => ({
    id: `${sport.slug}-static-${i}`,
    slug: sport.slug,
    title: sport.title,
    description: sport.description,
    dayType: entry.dayType,
    startTime: entry.time,
    trainerName: entry.trainer,
    price: 0, // price is only known from the seeded DB rows
  }));
}

// Fetch all sessions of one sport (grouped by slug) straight from Prisma.
// DB failures (binding missing, D1 outage, schema drift) fall back to the
// static classesData so a seeded-but-unavailable DB still renders instead of
// returning a 404 for a class the user can see on the /classes list page.
async function getClassSessions(slug: string) {
  const normalized = normalizeSlug(slug);
  try {
    const sessions = await prisma.class.findMany({
      where: { slug: { in: [normalized, slug.trim()] } },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });
    if (sessions.length > 0) return sessions;
  } catch (error) {
    console.error(
      `[classes/[slug]] DB query failed for slug "${normalized}":`,
      error instanceof Error ? error.message : error
    );
  }
  return getStaticFallbackSessions(normalized);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const sessions = await getClassSessions(params.slug);
  if (sessions.length === 0) return { title: "کلاس یافت نشد" };
  return {
    title: `کلاس ${sessions[0].title}`,
    description: (sessions[0].description ?? "").slice(0, 150),
  };
}

const DAY_TYPE_STYLES: Record<string, string> = {
  "روزهای فرد": "bg-turquoise/15 text-turquoise-light",
  "روزهای زوج": "bg-crimson/20 text-crimson-light",
  "پنجشنبه و جمعه": "bg-plum/10 text-plum",
};

export default async function ClassDetailPage({ params }: Props) {
  const sessions = await getClassSessions(params.slug);

  if (sessions.length === 0) {
    notFound();
  }

  const sport = sessions[0];

  return (
    <main className="min-h-screen bg-navy">
      {/* Hero */}
      <section className="bg-gradient-to-b from-navy-900 to-navy py-16">
        <div className="container-site">
          <nav
            aria-label="مسیر صفحه"
            className="mb-8 flex items-center gap-2 text-sm text-plum/70"
          >
            <Link href="/" prefetch className="transition hover:text-turquoise">
              خانه
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/classes" prefetch className="transition hover:text-turquoise">
              کلاس‌ها
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-cream">{sport.title}</span>
          </nav>

          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-crimson/20 px-4 py-1 text-xs font-bold tracking-wider text-crimson-light">
              سانس‌های هفتگی
            </span>
            <div className="mt-4 flex items-center justify-center gap-3">
              {(() => {
                const Icon = SPORT_ICONS[sport.slug ?? ""] ?? Dumbbell;
                return (
                  <span className="rounded-2xl bg-turquoise/15 p-3 text-turquoise-light" aria-hidden>
                    <Icon className="h-8 w-8" />
                  </span>
                );
              })()}
              <h1 className="text-3xl font-bold text-cream sm:text-5xl">
                {sport.title}
              </h1>
            </div>
            {sport.description && (
              <p className="mt-6 rounded-3xl border border-navy-800 bg-navy-800/70 p-5 text-base leading-relaxed text-plum shadow-soft sm:p-6 sm:text-lg">
                {sport.description}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Schedule */}
      <section className="py-12" aria-labelledby="schedule-title">
        <div className="container-site">
          <h2
            id="schedule-title"
            className="mb-8 text-center text-2xl font-bold text-cream"
          >
            برنامه هفتگی و مربیان
          </h2>

          <div className="mx-auto grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
            {sessions.map((session) => (
              <article
                key={session.id}
                className="flex flex-col justify-between rounded-3xl border border-navy-800 bg-navy-800 p-6 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-turquoise/50"
              >
                <div>
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${DAY_TYPE_STYLES[session.dayType] ??
                      "bg-turquoise/15 text-turquoise-light"
                      }`}
                  >
                    {session.dayType}
                  </span>

                  <div className="mt-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-plum/70">ساعت</p>
                      <p className="mt-0.5 text-lg font-bold text-cream">
                        {session.startTime}
                      </p>
                    </div>
                    <div className="text-left">
                      <p className="text-xs text-plum/70">مربی</p>
                      <p className="mt-0.5 text-lg font-bold text-turquoise-light">
                        {session.trainerName || "تعیین نشده"}
                      </p>
                    </div>
                  </div>

                  {session.price > 0 && (
                    <p className="mt-3 text-sm font-semibold text-plum">
                      ماهانه: {session.price.toLocaleString("fa-IR")} تومان
                    </p>
                  )}
                </div>

                {/* Book this specific session (only for real DB sessions —
                    static fallback sessions have "-static-" ids) */}
                {session.id.includes("-static-") ? (
                  <Link
                    href={`/login?callbackUrl=${encodeURIComponent(`/classes/${session.slug ?? sport.slug ?? ""}`)}`}
                    prefetch
                    className="mt-5 flex h-11 w-full items-center justify-center rounded-full border border-turquoise/40 text-sm font-bold text-turquoise-light transition hover:bg-turquoise/10"
                  >
                    ثبت‌نام برای رزرو
                  </Link>
                ) : (
                  <BookSessionButton
                    classId={session.id}
                    slug={session.slug}
                  />
                )}
              </article>
            ))}
          </div>

          {sessions.some((s) => s.startTime === "زمان نامشخص") && (
            <p className="mx-auto mt-6 max-w-3xl rounded-2xl bg-crimson/20 p-4 text-center text-sm text-plum">
              ⓘ برای برخی سانس‌های این کلاس هنوز ساعت دقیق مشخص نشده است؛ برای
              اطلاعات بیشتر با باشگاه تماس بگیرید.
            </p>
          )}

          {/* CTA — preserves class context for unauthenticated athletes */}
          <div className="mt-12 text-center">
            <Link
              href={`/dashboard/book?slug=${encodeURIComponent(sport.slug ?? "")}`}
              prefetch
              className="inline-flex items-center justify-center gap-2 rounded-full border border-turquoise/40 px-10 py-4 text-base font-bold text-turquoise-light transition hover:bg-turquoise/10"
            >
              مشاهده همه سانس‌ها در صفحه رزرو
              <span aria-hidden="true">←</span>
            </Link>
            <p className="mt-3 text-sm text-plum/70">
              ثبت‌نام سریع آنلاین — ظرفیت هر سانس محدود است.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

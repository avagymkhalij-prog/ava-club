"use client";

// Homepage tabbed section: one compact segmented control switching between
// مربیان / کلاس‌ها / تایم — no page reload, no layout jump (fade-in on
// switch). Keeps the homepage short on mobile instead of three long stacked
// sections.
// Legacy anchor support: header links #trainers / #classes / #schedule map
// onto the matching tab, with hidden anchor targets placed at the section
// top so browser focus/scroll lands correctly.
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Trainer } from "@/lib/content";
import type { ClassItem } from "@/data/classesData";
import type { ScheduleSlotView } from "@/lib/db-content";

type TabKey = "trainers" | "classes" | "schedule";

const TABS: { key: TabKey; label: string }[] = [
  { key: "trainers", label: "معرفی مربیان" },
  { key: "classes", label: "لیست کلاس‌ها" },
  { key: "schedule", label: "تایم" },
];

// ---------- Shared filter chips (day + coach) ----------

const FA_DAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const DAY_ORDER: Record<string, number> = Object.fromEntries(
  FA_DAYS.map((d, i) => [d, i])
);

function FilterChips({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string; // "" = all
  onChange: (v: string) => void;
}) {
  const all = value === "";
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-1.5"
    >
      <span className="me-1 text-xs text-plum/70">{label}:</span>
      <button
        type="button"
        aria-pressed={all}
        onClick={() => onChange("")}
        className={`min-h-9 rounded-full px-3.5 text-xs font-bold transition ${
          all ? "bg-turquoise text-navy-900" : "border border-navy text-plum hover:text-cream"
        }`}
      >
        {label === "روز" ? "همه" : "همه مربیان"}
      </button>
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? "" : opt)}
            className={`min-h-9 rounded-full px-3.5 text-xs font-bold transition ${
              active
                ? "bg-turquoise text-navy-900"
                : "border border-navy text-plum hover:text-cream"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

// ---------- Coaches view ----------

function TrainerCard({ t }: { t: Trainer }) {
  return (
    <article className="flex h-full flex-col overflow-hidden card-surface shadow-soft">
      {/* Compact, fully-visible avatar container — no cropped blocks */}
      <div className="relative h-44 w-full shrink-0 overflow-hidden bg-gradient-to-b from-navy-900 to-navy sm:h-48">
        <Image
          src={t.image || "/images/trainers/trainer-1.svg"}
          alt={`عکس مربی ${t.name}`}
          fill
          className="object-cover object-center"
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 22vw"
        />
        {/* Soft fade into the card body so the image never ends abruptly */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-navy-800 to-transparent" aria-hidden />
      </div>
      <div className="flex flex-1 flex-col p-4 text-center sm:p-5">
        <h3 className="break-anywhere text-base font-bold leading-7 text-cream sm:text-lg">{t.name}</h3>
        <p className="mt-1 text-sm font-medium leading-6 text-turquoise">{t.specialty}</p>
        <div className="mx-auto mt-2 h-px w-10 rounded-full bg-turquoise/30" aria-hidden />
        <p className="mt-2 line-clamp-3 text-[13px] leading-6 text-plum sm:text-sm">{t.bio}</p>
      </div>
    </article>
  );
}

function TrainersView({ trainers }: { trainers: Trainer[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {trainers.map((t) => (
        <TrainerCard key={t.name} t={t} />
      ))}
    </div>
  );
}

// ---------- Classes view ----------

function ClassesView({ classes }: { classes: ClassItem[] }) {
  const [coach, setCoach] = useState("");
  const coaches = useMemo(
    () =>
      Array.from(
        new Set(classes.flatMap((c) => c.schedule.map((s) => s.trainer)).filter(Boolean))
      ).sort(),
    [classes]
  );
  const filtered = coach ? classes.filter((c) => c.schedule.some((s) => s.trainer === coach)) : classes;

  return (
    <>
      {coaches.length > 1 && (
        <div className="mb-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <FilterChips
            label="مربی"
            options={coaches}
            value={coach}
            onChange={setCoach}
          />
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((sport) => (
          <Link
            key={sport.slug}
            href={`/classes/${sport.slug}`}
            prefetch
            className="group flex flex-col justify-between card-surface p-5 transition duration-300 hover:-translate-y-1 hover:border-turquoise sm:p-6"
            aria-label={`جزئیات کلاس ${sport.title}`}
          >
            <div>
              <span className="inline-block rounded-full bg-crimson/30 px-3 py-1 text-xs font-bold text-crimson-light">
                {sport.schedule.length} سانس در هفته
              </span>
              <h3 className="mt-3 text-lg font-bold text-cream sm:text-xl">
                {sport.title}
              </h3>
              <p className="mt-2 line-clamp-2 text-sm leading-6 text-plum">
                {sport.description}
              </p>
            </div>

            <div className="mt-4">
              <p className="mb-3 break-anywhere text-xs text-plum/70">
                مربیان:{" "}
                {Array.from(new Set(sport.schedule.map((s) => s.trainer))).join(
                  "، "
                )}
              </p>
              <span className="flex h-11 w-full items-center justify-center rounded-full bg-turquoise text-sm font-bold text-navy-900 transition group-hover:bg-turquoise-light">
                مشاهده جزئیات و سانس‌ها
              </span>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8 text-center">
        <Link
          href="/classes"
          prefetch
          className="inline-flex items-center gap-2 rounded-full border border-crimson-light px-8 py-3 text-sm font-bold text-crimson-light transition hover:bg-navy-800"
        >
          مشاهده همه کلاس‌ها
          <span aria-hidden="true">←</span>
        </Link>
      </div>
    </>
  );
}

// ---------- Weekly timings view ----------

const DAY_TYPE_BADGE: Record<string, string> = {
  "روزهای زوج": "bg-turquoise/15 text-turquoise-light",
  "روزهای فرد": "bg-crimson/20 text-crimson-light",
  "پنجشنبه و جمعه": "bg-plum/20 text-plum",
};

type Row = {
  classTitle: string;
  slug: string;
  dayType: string;
  days?: string;
  time: string;
  trainer: string;
  sortKey: number;
  remaining: number | null; // null = unlimited / unknown
};

function toMinutes(time: string): number {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const first = time.split(" تا ")[0] ?? time;
  const digits = first
    .split("")
    .map((ch) => (persian.includes(ch) ? String(persian.indexOf(ch)) : ch))
    .join("");
  const [h, m] = digits.replace(/[^0-9:]/g, "").split(":");
  return (Number(h) || 0) * 60 + (Number(m) || 0);
}

function TimingsView({ slots }: { slots: ScheduleSlotView[] }) {
  const [day, setDay] = useState("");
  const [coach, setCoach] = useState("");

  const coaches = useMemo(
    () => Array.from(new Set(slots.map((s) => s.trainerName).filter(Boolean))).sort(),
    [slots]
  );

  const rows: Row[] = slots
    .filter((s) => !day || s.dayLabel === day)
    .filter((s) => !coach || s.trainerName === coach)
    .map((s) => ({
      classTitle: s.classTitle,
      slug: "",
      dayType: s.dayLabel,
      days: undefined,
      time: s.endTime ? `${s.startTime} تا ${s.endTime}` : s.startTime,
      trainer: s.trainerName,
      sortKey: toMinutes(s.startTime),
      remaining:
        s.capacity && s.capacity > 0
          ? Math.max(0, s.capacity - (s.booked ?? 0))
          : null,
    }))
    .sort((a, b) => {
      const d = (DAY_ORDER[a.dayType] ?? 99) - (DAY_ORDER[b.dayType] ?? 99);
      return d !== 0 ? d : a.sortKey - b.sortKey;
    });

  const hasDays = slots.some((s) => FA_DAYS.includes(s.dayLabel));

  return (
    <div className="space-y-4">
      {(hasDays || coaches.length > 1) && (
        <div className="flex flex-col gap-2 rounded-2xl bg-navy-900/50 p-3">
          {hasDays && (
            <div className="overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <FilterChips label="روز" options={FA_DAYS} value={day} onChange={setDay} />
            </div>
          )}
          {coaches.length > 1 && (
            <div className="overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <FilterChips
                label="مربی"
                options={coaches}
                value={coach}
                onChange={setCoach}
              />
            </div>
          )}
        </div>
      )}
      {rows.length === 0 ? (
        <p className="rounded-2xl bg-navy-900/60 p-8 text-center text-sm text-plum/70">
          تایمی برای این فیلترها پیدا نشد.
        </p>
      ) : (
      <>
      <div className="overflow-hidden card-surface shadow-soft">
      {/* Desktop table */}
      <div className="hidden md:block">
        <table className="w-full text-right text-sm">
          <thead>
            <tr className="bg-turquoise text-navy-900">
              <th scope="col" className="px-6 py-4 font-bold">کلاس</th>
              <th scope="col" className="px-6 py-4 font-bold">روزهای برگزاری</th>
              <th scope="col" className="px-6 py-4 font-bold">ساعت</th>
              <th scope="col" className="px-6 py-4 font-bold">مربی</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy">
            {rows.map((row) => (
              <tr key={`${row.slug}-${row.time}-${row.dayType}`} className="transition-colors hover:bg-navy/60">
                <td className="px-6 py-4 font-bold text-cream">{row.classTitle}</td>
                <td className="px-6 py-4">
                  <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${DAY_TYPE_BADGE[row.dayType] ?? "bg-turquoise/15 text-turquoise-light"}`}>
                    {row.dayType}
                  </span>
                  {row.days && <span className="mr-2 text-xs text-plum/70">{row.days}</span>}
                  {row.remaining !== null && (
                    <span className={`mr-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${row.remaining === 0 ? "bg-crimson text-cream" : "bg-plum/20 text-plum"}`}>
                      {row.remaining === 0 ? "تکمیل ظرفیت" : `${row.remaining.toLocaleString("fa-IR")} جای خالی`}
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 font-semibold text-plum" dir="rtl">{row.time}</td>
                <td className="px-6 py-4 text-turquoise-light">{row.trainer}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>

      {/* Mobile stacked cards */}
      <div className="divide-y divide-navy md:hidden">
        {rows.map((row) => (
          <div key={`${row.slug}-m-${row.time}-${row.dayType}`} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-cream">{row.classTitle}</h3>
              <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${DAY_TYPE_BADGE[row.dayType] ?? "bg-turquoise/15 text-turquoise-light"}`}>
                {row.dayType}
              </span>
            </div>
            {row.days && <p className="mt-1 text-xs text-plum/70">{row.days}</p>}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
              <p className="font-semibold text-plum">⏰ {row.time}</p>
              <p className="text-turquoise-light">👤 {row.trainer}</p>
            </div>
            {row.remaining !== null && (
              <p className={`mt-1 text-xs font-bold ${row.remaining === 0 ? "text-crimson-light" : "text-plum/80"}`}>
                {row.remaining === 0
                  ? "تکمیل ظرفیت"
                  : `${row.remaining.toLocaleString("fa-IR")} جای خالی`}
              </p>
            )}
          </div>
        ))}
      </div>
      </>
      )}
    </div>
  );
}

// ---------- Section shell ----------

const TAB_PANEL_ID: Record<TabKey, string> = {
  trainers: "panel-trainers",
  classes: "panel-classes",
  schedule: "panel-schedule",
};

// Legacy in-page anchors → tab keys
const ANCHOR_TO_TAB: Record<string, TabKey> = {
  "#trainers": "trainers",
  "#classes": "classes",
  "#schedule": "schedule",
};

export default function HomepageTabs({
  trainers,
  classes,
  scheduleSlots,
}: {
  trainers: Trainer[];
  classes: ClassItem[];
  scheduleSlots: ScheduleSlotView[];
}) {
  const [tab, setTab] = useState<TabKey>("trainers");

  // Support /#classes style links (header nav): if the URL hash matches a
  // tab, switch to it immediately and whenever the hash changes later.
  useEffect(() => {
    const applyHash = () => {
      const t = ANCHOR_TO_TAB[window.location.hash];
      if (t) setTab(t);
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  return (
    <section
      id="coaches-classes-schedule"
      className="bg-navy-900 py-16 sm:py-20"
      aria-label="مربیان، کلاس‌ها و برنامه هفتگی"
    >
      {/* Hidden anchor targets so legacy in-page links (#trainers, #classes,
          #schedule) scroll here; the section scrolls into view. */}
      <span id="trainers" className="block h-0 scroll-mt-20" aria-hidden />
      <span id="classes" className="block h-0 scroll-mt-20" aria-hidden />
      <span id="schedule" className="block h-0 scroll-mt-20" aria-hidden />

      <div className="container-site">
        {/* Segmented control */}
        <div
          role="tablist"
          aria-label="بخش‌های صفحه اصلی"
          className="mx-auto mb-8 flex w-full max-w-md items-center gap-1 rounded-full border border-navy-800 bg-navy-800/60 p-1.5"
        >
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`tab-${key}`}
              aria-selected={tab === key}
              aria-controls={TAB_PANEL_ID[key]}
              onClick={() => setTab(key)}
              className={`min-h-11 flex-1 rounded-full px-2 text-sm font-bold transition-all duration-200 ${tab === key
                ? "bg-turquoise text-navy-900 shadow-soft"
                : "text-plum hover:text-cream"
                }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Panel — keyed remount gives a subtle fade-in without layout jump */}
        <div
          key={tab}
          role="tabpanel"
          id={TAB_PANEL_ID[tab]}
          aria-labelledby={`tab-${tab}`}
          className="animate-[fadeIn_.25s_ease-out]"
        >
          {tab === "trainers" && <TrainersView trainers={trainers} />}
          {tab === "classes" && <ClassesView classes={classes} />}
          {tab === "schedule" && <TimingsView slots={scheduleSlots} />}
        </div>
      </div>
    </section>
  );
}

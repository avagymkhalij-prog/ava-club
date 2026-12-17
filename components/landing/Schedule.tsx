// Weekly schedule: interactive filter tabs + responsive rows.
// Desktop shows a polished table; mobile renders clean stacked cards
// (no horizontal scrolling).
"use client";

import { useMemo, useState } from "react";
import { classesData } from "@/data/classesData";
import SectionHeading from "./SectionHeading";

type Filter = "همه روزها" | "روزهای زوج" | "روزهای فرد" | "پنجشنبه و جمعه";

const FILTERS: Filter[] = [
  "همه روزها",
  "روزهای زوج",
  "روزهای فرد",
  "پنجشنبه و جمعه",
];

// Convert Persian digit time to sortable minutes (uses first time of entry).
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

const DAY_TYPE_BADGE: Record<string, string> = {
  "روزهای زوج": "bg-turquoise/15 text-turquoise-light",
  "روزهای فرد": "bg-crimson/20 text-crimson-light",
  "پنجشنبه و جمعه": "bg-plum/20 text-plum",
};

type Row = {
  classTitle: string;
  slug: string;
  dayType: string;
  note?: string;
  time: string;
  trainer: string;
  sortKey: number;
};

export default function Schedule() {
  const [filter, setFilter] = useState<Filter>("همه روزها");

  const rows = useMemo<Row[]>(() => {
    const all: Row[] = [];
    classesData.forEach((sport) => {
      sport.schedule.forEach((entry) => {
        all.push({
          classTitle: sport.title,
          slug: sport.slug,
          dayType: entry.dayType,
          note: entry.days,
          time: entry.time,
          trainer: entry.trainer,
          sortKey: toMinutes(entry.time),
        });
      });
    });
    return all
      .filter((r) => filter === "همه روزها" || r.dayType === filter)
      .sort((a, b) => a.sortKey - b.sortKey);
  }, [filter]);

  return (
    <section id="schedule" className="py-20" aria-labelledby="schedule-title">
      <div className="container-site">
        <SectionHeading
          badge="برنامه هفتگی"
          title="جدول کلاس‌های هفته"
          subtitle="زمان مناسب خود را پیدا کنید و از داشبورد عضویت، کلاس‌تان را رزرو کنید."
        />

        {/* Filter tabs — single-line scroll on mobile, centered wrap on md+ */}
        <div
          className="mb-8 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="فیلتر روزهای کلاس"
        >
          {FILTERS.map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-bold transition duration-200 sm:px-5 ${filter === f
                ? "bg-turquoise text-navy-900 shadow-soft"
                : "border border-navy-800 bg-navy-800 text-plum hover:border-turquoise/50 hover:text-turquoise-light"
                }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-3xl border border-navy-800 bg-navy-800 shadow-soft">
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
                  <tr
                    key={`${row.slug}-${row.time}-${row.dayType}`}
                    className="transition-colors hover:bg-navy/60"
                  >
                    <td className="px-6 py-4 font-bold text-cream">
                      {row.classTitle}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${DAY_TYPE_BADGE[row.dayType] ?? "bg-turquoise/15 text-turquoise-light"
                          }`}
                      >
                        {row.dayType}
                      </span>
                      {row.note && (
                        <span className="mr-2 text-xs text-plum/70">{row.note}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-semibold text-plum" dir="rtl">
                      {row.time}
                    </td>
                    <td className="px-6 py-4 text-turquoise-light">{row.trainer}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-navy md:hidden">
            {rows.map((row) => (
              <div
                key={`${row.slug}-m-${row.time}-${row.dayType}`}
                className="p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-bold text-cream">{row.classTitle}</h3>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${DAY_TYPE_BADGE[row.dayType] ?? "bg-turquoise/15 text-turquoise-light"
                      }`}
                  >
                    {row.dayType}
                  </span>
                </div>
                {row.note && (
                  <p className="mt-1 text-xs text-plum/70">{row.note}</p>
                )}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
                  <p className="font-semibold text-plum">⏰ {row.time}</p>
                  <p className="text-turquoise-light">👤 {row.trainer}</p>
                </div>
              </div>
            ))}
          </div>

          {rows.length === 0 && (
            <p className="p-8 text-center text-plum">
              سانسی برای این فیلتر ثبت نشده است.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

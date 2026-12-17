// Landing classes section: shows every discipline from static data.
// Clicking a card navigates to /classes/[slug] for full schedule details.
import Link from "next/link";
import { classesData } from "@/data/classesData";
import SectionHeading from "./SectionHeading";

export default function Classes() {
  return (
    <section id="classes" className="py-20 bg-navy" aria-labelledby="classes-title">
      <div className="container-site">
        <SectionHeading
          badge="کلاس‌های ما"
          title="کلاس مورد علاقه‌ات را پیدا کن"
          subtitle="با هر سلیقه‌ای که داری، یه کلاس عالی اینجا هست!"
        />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {classesData.map((sport) => (
            <Link
              key={sport.slug}
              href={`/classes/${sport.slug}`}
              prefetch
              className="group flex flex-col justify-between rounded-3xl border border-navy-800 bg-navy-800 p-6 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-turquoise"
              aria-label={`جزئیات کلاس ${sport.title}`}
            >
              <div>
                <span className="inline-block rounded-full bg-crimson/30 px-3 py-1 text-xs font-bold text-crimson-light">
                  {sport.schedule.length} سانس در هفته
                </span>

                <h3 className="mt-3 text-xl font-bold text-cream">
                  {sport.title}
                </h3>

                <p className="mt-2 line-clamp-3 text-sm leading-7 text-plum">
                  {sport.description}
                </p>
              </div>

              <div className="mt-5">
                <p className="mb-4 text-xs text-plum/70">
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

        <div className="mt-10 text-center">
          <Link
            href="/classes"
            prefetch
            className="inline-flex items-center gap-2 rounded-full border border-crimson-light px-8 py-3 text-sm font-bold text-crimson-light transition hover:bg-navy-800"
          >
            مشاهده همه کلاس‌ها
            <span aria-hidden="true">←</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

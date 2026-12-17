import type { Metadata } from "next";
import Link from "next/link";
import { classesData } from "@/data/classesData";
import SectionHeading from "@/components/landing/SectionHeading";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "کلاس‌های باشگاه",
  description:
    "همه کلاس‌های باشگاه آوا — یوگا، کراس فیت، TRX، تکواندو، ایروبیک، ژیمناستیک و بیشتر؛ با برنامه هفتگی و مربیان هر سانس.",
};

export default function ClassesPage() {
  return (
    <main className="min-h-screen bg-navy">
      <section className="bg-gradient-to-b from-navy-900 to-navy py-16">
        <div className="container-site">
          <SectionHeading
            badge="کلاس‌های ما"
            title="انواع کلاس‌های باشگاه آوا"
            subtitle="روی هر کلاس کلیک کنید تا برنامه هفتگی، ساعت سانس‌ها و مربیان آن را ببینید."
          />
        </div>
      </section>

      <section className="py-12">
        <div className="container-site">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {classesData.map((sport) => (
              <article
                key={sport.slug}
                className="group flex flex-col justify-between rounded-3xl border border-navy-800 bg-navy-800 p-6 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-turquoise"
              >
                <div>
                  <span className="inline-block rounded-full bg-crimson/20 px-3 py-1 text-xs font-bold text-crimson-light">
                    {sport.schedule.length} سانس در هفته
                  </span>

                  <h2 className="mt-3 text-xl font-bold text-cream">
                    {sport.title}
                  </h2>

                  <p className="mt-2 line-clamp-3 text-sm leading-7 text-plum">
                    {sport.description}
                  </p>
                </div>

                <div className="mt-5">
                  <p className="mb-4 text-xs text-plum/70">
                    مربیان: {Array.from(
                      new Set(sport.schedule.map((s) => s.trainer))
                    ).join("، ")}
                  </p>

                  <Link
                    href={`/classes/${sport.slug}`}
                    prefetch
                    className="flex h-11 w-full items-center justify-center rounded-full bg-turquoise text-sm font-bold text-navy-900 transition group-hover:bg-turquoise-light"
                  >
                    مشاهده جزئیات و سانس‌ها
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

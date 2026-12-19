import Hero from "@/components/landing/Hero";
import HomepageTabs from "@/components/landing/HomepageTabs";
import { getTrainers, getClasses, getScheduleSlots } from "@/lib/db-content";
import AnnouncementBanner from "@/components/landing/AnnouncementBanner";
import { getActiveAnnouncement } from "@/lib/announcement";

export const dynamic = "force-dynamic";

// Static landing page — instant server render + full CDN caching on Pages.
// The three former stacked sections (مربیان / کلاس‌ها / تایم) are combined
// into one tabbed section (HomepageTabs) to keep the mobile page short.
// The section carries ids #trainers/#classes/#schedule via a client shim so
// legacy header anchor links (#classes, #trainers, #schedule) still land on
// the right tab.
export default async function HomePage() {
  const [trainers, classes, scheduleSlots, announcement] = await Promise.all([
    getTrainers(),
    getClasses(),
    getScheduleSlots(),
    getActiveAnnouncement(),
  ]);

  return (
    <main>
      <AnnouncementBanner text={announcement?.text ?? null} />
      <Hero />
      <HomepageTabs
        trainers={trainers}
        classes={classes}
        scheduleSlots={scheduleSlots}
      />
    </main>
  );
}

// Server-side data loaders for DB-driven homepage content (Trainers / Classes /
// Weekly schedule). All queries are try/catch-wrapped and fall back to the
// original static arrays in lib/content.ts + data/classesData.ts so the live
// site never breaks if D1 is unreachable or a table is missing.
import { prisma } from "@/lib/prisma";
import { TRAINERS, type Trainer } from "@/lib/content";
import { classesData, type ClassItem } from "@/data/classesData";

export type ScheduleSlotView = {
  id: string;
  classTitle: string;
  trainerName: string;
  dayLabel: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

export async function getTrainers(): Promise<Trainer[]> {
  try {
    const rows = await prisma.trainer.findMany({ orderBy: { name: "asc" } });
    if (rows.length === 0) return TRAINERS;
    return rows.map((t) => ({
      name: t.name,
      specialty: t.specialty ?? "",
      bio: t.bio ?? "",
      image: t.photoUrl ?? "/images/trainers/trainer-1.svg",
    }));
  } catch {
    return TRAINERS;
  }
}

export async function getClasses(): Promise<ClassItem[]> {
  try {
    const rows = await prisma.class.findMany({
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });
    if (rows.length === 0) return classesData;

    // Group classes by slug (like the old static data) so the homepage cards
    // and detail pages keep working.
    const bySlug = new Map<string, ClassItem>();
    for (const c of rows) {
      const slug = c.slug || c.id;
      let item = bySlug.get(slug);
      if (!item) {
        item = { slug, title: c.title, description: c.description ?? "", schedule: [] };
        bySlug.set(slug, item);
      }
      item.schedule.push({
        dayType: c.dayType as ClassItem["schedule"][number]["dayType"],
        time: `${c.startTime} تا ${c.endTime}`,
        trainer: c.trainerName,
      });
    }
    return Array.from(bySlug.values());
  } catch {
    return classesData;
  }
}

export async function getScheduleSlots(): Promise<ScheduleSlotView[]> {
  try {
    const rows = await prisma.scheduleSlot.findMany({
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });
    if (rows.length === 0) throw new Error("empty");
    return rows.map((s) => ({
      id: s.id,
      classTitle: s.classTitle,
      trainerName: s.trainerName,
      dayLabel: s.dayLabel,
      dayOfWeek: s.dayOfWeek,
      startTime: s.startTime,
      endTime: s.endTime,
    }));
  } catch {
    // Fallback: build slots from the static data so the تایم tab never empties.
    return classesData.flatMap((sport, si) =>
      sport.schedule.map((entry, ei) => ({
        id: `static-${si}-${ei}`,
        classTitle: entry.days ? `${sport.title} (${entry.days})` : sport.title,
        trainerName: entry.trainer,
        dayLabel: entry.dayType,
        dayOfWeek: 0,
        startTime: entry.time,
        endTime: "",
      }))
    );
  }
}

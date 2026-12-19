// Club announcement helpers — read for homepage/dashboard, write for /admin.
// All reads are try/catch-safe with an empty fallback so a missing table or a
// D1 hiccup never breaks a page.
import { prisma } from "@/lib/prisma";

export type AnnouncementView = {
  id: string;
  text: string;
  active: boolean;
  updatedAt: string;
};

/** Single active announcement (or null when none/cleared/unreachable). */
export async function getActiveAnnouncement(): Promise<AnnouncementView | null> {
  try {
    const row = await prisma.announcement.findFirst({
      where: { active: true },
      orderBy: { updatedAt: "desc" },
    });
    return row
      ? {
          id: row.id,
          text: row.text,
          active: row.active,
          updatedAt: row.updatedAt.toISOString(),
        }
      : null;
  } catch (e) {
    console.error(
      "[announcement] read failed:",
      e instanceof Error ? e.message : e
    );
    return null;
  }
}

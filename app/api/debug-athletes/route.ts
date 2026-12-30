import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/server-session";
import { isAdminUser } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** TEMP DEBUG route — reports the exact exception /admin/athletes hits. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, step: "no-session" });
  if (!(await isAdminUser(session))) {
    return NextResponse.json({ ok: false, step: "not-admin" });
  }

  const steps: Record<string, string> = {};
  // Replicate the EXACT page queries (same take / include as /admin/athletes)
  try {
    const users = await prisma.user
      .findMany({ orderBy: { createdAt: "desc" }, take: 100 })
      .then((u) => {
        steps.users = "ok:" + u.length;
        return u;
      }, (e: unknown) => {
        steps.users = e instanceof Error ? e.message : String(e);
        return [];
      });
    void users;
  } catch (e) {
    steps.users = e instanceof Error ? e.message : String(e);
  }
  try {
    const payments = await prisma.payment
      .findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { user: { select: { name: true, nationalId: true } } },
      })
      .then((p) => {
        steps.payments = "ok:" + p.length;
        return p;
      }, (e: unknown) => {
        steps.payments = e instanceof Error ? e.message : String(e);
        return [];
      });
    void payments;
  } catch (e) {
    steps.payments = e instanceof Error ? e.message : String(e);
  }
  try {
    const bookings = await prisma.booking
      .findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          user: { select: { name: true } },
          class: { select: { title: true } },
        },
      })
      .then((b) => {
        steps.bookings = "ok:" + b.length;
        return b;
      }, (e: unknown) => {
        steps.bookings = e instanceof Error ? e.message : String(e);
        return [];
      });
    void bookings;
  } catch (e) {
    steps.bookings = e instanceof Error ? e.message : String(e);
  }
  // Module-level import check for the server actions the page pulls in
  try {
    const m = await import("@/app/admin/content-actions");
    steps.contentActions = Object.keys(m).join(",");
  } catch (e) {
    steps.contentActions = e instanceof Error ? e.message : String(e);
  }
  try {
    const m = await import("@/app/admin/export-actions");
    steps.exportActions = Object.keys(m).join(",");
  } catch (e) {
    steps.exportActions = e instanceof Error ? e.message : String(e);
  }
  return NextResponse.json({ ok: true, steps });
}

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
  try {
    const users = await prisma.user
      .findMany({ orderBy: { createdAt: "desc" }, take: 5 })
      .catch((e: unknown) => {
        steps.users = e instanceof Error ? e.message : String(e);
        return [];
      });
    steps.usersOk = String(users.length);
  } catch (e) {
    steps.users = e instanceof Error ? e.message : String(e);
  }
  try {
    const payments = await prisma.payment
      .findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { user: { select: { name: true, nationalId: true } } },
      })
      .catch((e: unknown) => {
        steps.payments = e instanceof Error ? e.message : String(e);
        return [];
      });
    steps.paymentsOk = String(payments.length);
  } catch (e) {
    steps.payments = e instanceof Error ? e.message : String(e);
  }
  try {
    const bookings = await prisma.booking
      .findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          user: { select: { name: true } },
          class: { select: { title: true } },
        },
      })
      .catch((e: unknown) => {
        steps.bookings = e instanceof Error ? e.message : String(e);
        return [];
      });
    steps.bookingsOk = String(bookings.length);
  } catch (e) {
    steps.bookings = e instanceof Error ? e.message : String(e);
  }
  return NextResponse.json({ ok: true, steps });
}

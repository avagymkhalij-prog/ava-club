import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server-session";
export const dynamic = "force-dynamic";

// ---------- Helpers ----------

/** Current month key, e.g. "1404-09" (Jalali approximated from Gregorian) */
function currentMonthKey(): string {
  // Use Intl to get the Persian calendar year/month — supported in both
  // Node.js and Cloudflare Workers runtimes.
  const parts = new Intl.DateTimeFormat("en-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === "year")?.value ?? "1404";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

function unauthorized() {
  return Response.json(
    { error: "برای رزرو کلاس ابتدا وارد حساب خود شوید." },
    { status: 401 }
  );
}

// ---------- GET: list the logged-in athlete's bookings ----------

export async function GET() {
  const session = await getSession();
  if (!session?.id) return unauthorized();

  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: session.id, status: { not: "CANCELLED" } },
      include: { class: true },
      orderBy: { createdAt: "desc" },
    });
    return Response.json({ bookings });
  } catch (error) {
    console.error(
      "[api/bookings] GET failed:",
      error instanceof Error ? error.message : error
    );
    return Response.json(
      { bookings: [], error: "خطا در دریافت رزروها" },
      { status: 503 }
    );
  }
}

// ---------- DELETE: cancel one of the logged-in athlete's bookings ----------

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session?.id) return unauthorized();

  let body: { bookingId?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }

  const bookingId = (body.bookingId ?? "").trim();
  if (!bookingId) {
    return Response.json(
      { error: "شناسه رزرو ارسال نشده است." },
      { status: 400 }
    );
  }

  try {
    // Only the owner can cancel their own booking (scoped to session.id).
    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, userId: session.id },
      include: { class: { select: { slug: true } } },
    });
    if (!booking) {
      return Response.json(
        { error: "رزرو مورد نظر پیدا نشد." },
        { status: 404 }
      );
    }
    if (booking.status === "CANCELLED") {
      return Response.json(
        { error: "این رزرو قبلاً لغو شده است." },
        { status: 409 }
      );
    }

    await prisma.booking.update({
      where: { id: booking.id },
      data: { status: "CANCELLED" },
    });

    // Refresh every cached view that shows bookings (dashboard tabs, class
    // detail capacity, booking lists).
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/bookings");
    revalidatePath("/classes");
    if (booking.class?.slug) {
      revalidatePath(`/classes/${booking.class.slug}`);
    }

    return Response.json({ ok: true, message: "رزرو با موفقیت لغو شد." });
  } catch (error) {
    console.error(
      "[api/bookings] DELETE failed:",
      error instanceof Error ? error.message : error
    );
    return Response.json(
      { error: "خطا در لغو رزرو. لطفاً دوباره تلاش کنید." },
      { status: 503 }
    );
  }
}

// ---------- POST: create a booking / enrollment ----------

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.id) return unauthorized();

  let body: { classId?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }

  const classId = (body.classId ?? "").trim();
  if (!classId) {
    return Response.json(
      { error: "شناسه کلاس ارسال نشده است." },
      { status: 400 }
    );
  }

  const userId = session.id;

  try {
    const gymClass = await prisma.class.findUnique({ where: { id: classId } });
    if (!gymClass) {
      return Response.json(
        { error: "سانس مورد نظر پیدا نشد." },
        { status: 404 }
      );
    }

    // Prevent duplicate active bookings for the same class/session
    const existing = await prisma.booking.findUnique({
      where: { userId_classId: { userId, classId } },
    });
    if (existing && existing.status !== "CANCELLED") {
      return Response.json(
        { error: "شما قبلاً این سانس را رزرو کرده‌اید." },
        { status: 409 }
      );
    }

    // Capacity check
    const activeBookings = await prisma.booking.count({
      where: { classId, status: { not: "CANCELLED" } },
    });
    if (activeBookings >= gymClass.capacity) {
      return Response.json(
        { error: "ظرفیت این سانس تکمیل شده است." },
        { status: 409 }
      );
    }

    const monthKey = currentMonthKey();
    const price = gymClass.price;

    // Cloudflare D1 does NOT support interactive transactions
    // (prisma.$transaction(async tx => ...)); use a sequential chain wrapped
    // in a batch-style flow with explicit error handling instead.
    // 1. Booking row (reactivate a cancelled one or create new)
    let bookingId: string;
    if (existing && existing.status === "CANCELLED") {
      const updated = await prisma.booking.update({
        where: { id: existing.id },
        data: { status: "PENDING" },
      });
      bookingId = updated.id;
    } else {
      const created = await prisma.booking.create({
        data: { userId, classId, status: "PENDING" },
      });
      bookingId = created.id;
    }

    // 2 + 3. Membership & Payment records for the current Persian month.
    const existingMembership = await prisma.membership.findUnique({
      where: {
        userId_plan_month: { userId, plan: "MONTHLY", month: monthKey },
      },
    });
    if (existingMembership) {
      await prisma.membership.update({
        where: { id: existingMembership.id },
        data: { status: "ACTIVE" },
      });
    } else {
      await prisma.membership.create({
        data: {
          userId,
          plan: "MONTHLY",
          month: monthKey,
          status: "ACTIVE",
          startDate: new Date(),
          // end of the current Gregorian month as an approximation
          endDate: new Date(
            new Date().getFullYear(),
            new Date().getMonth() + 1,
            0,
            23,
            59,
            59
          ),
        },
      });
    }

    const existingPayment = await prisma.payment.findUnique({
      where: {
        userId_plan_month: { userId, plan: "MONTHLY", month: monthKey },
      },
    });
    if (existingPayment) {
      await prisma.payment.update({
        where: { id: existingPayment.id },
        data: { status: "UNPAID", amount: price },
      });
    } else {
      await prisma.payment.create({
        data: {
          userId,
          amount: price,
          plan: "MONTHLY",
          month: monthKey,
          status: "UNPAID",
        },
      });
    }

    return Response.json({
      booking: { id: bookingId, classId },
      message: "رزرو با موفقیت ثبت شد. برای پرداخت ماهانه به داشبورد بروید.",
    });
  } catch (error) {
    console.error(
      "[api/bookings] POST failed:",
      error instanceof Error ? error.message : error
    );
    return Response.json(
      { error: "خطا در ثبت رزرو. لطفاً دوباره تلاش کنید." },
      { status: 503 }
    );
  }
}

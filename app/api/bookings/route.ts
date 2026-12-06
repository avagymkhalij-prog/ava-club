import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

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
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return unauthorized();

  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: session.user.id, status: { not: "CANCELLED" } },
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

// ---------- POST: create a booking / enrollment ----------

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return unauthorized();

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

  const userId = session.user.id;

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

    const booking = await prisma.$transaction(async (tx) => {
      // 1. Booking (reactivate a cancelled one or create new)
      const bookingRow =
        existing && existing.status === "CANCELLED"
          ? await tx.booking.update({
              where: { id: existing.id },
              data: { status: "PENDING" },
            })
          : await tx.booking.create({
              data: { userId, classId, status: "PENDING" },
            });

      // 2. Membership record for the current Persian month
      await tx.membership.upsert({
        where: { userId_plan_month: { userId, plan: "MONTHLY", month: monthKey } },
        update: { status: "ACTIVE" },
        create: {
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

      // 3. Payment record for the current month (unpaid until Zarinpal settles)
      await tx.payment.upsert({
        where: {
          userId_plan_month: { userId, plan: "MONTHLY", month: monthKey },
        },
        update: { status: "UNPAID", amount: price },
        create: {
          userId,
          amount: price,
          plan: "MONTHLY",
          month: monthKey,
          status: "UNPAID",
        },
      });

      return bookingRow;
    });

    return Response.json({
      booking: { id: booking.id, classId: booking.classId },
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

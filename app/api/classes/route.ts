import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// API route used by the booking page (client) to fetch bookable classes.
export async function GET() {
  try {
    const classes = await prisma.class.findMany({
      select: {
        id: true,
        title: true,
        description: true,
        slug: true,
        dayOfWeek: true,
        startTime: true,
        endTime: true,
        capacity: true,
        price: true,
        trainer: { select: { name: true } },
        _count: { select: { bookings: true } },
      },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });
    return Response.json({ classes });
  } catch (error) {
    console.error(
      "[api/classes] DB query failed:",
      error instanceof Error ? error.message : error
    );
    return Response.json(
      { classes: [], error: "خطا در دریافت کلاس‌ها" },
      { status: 503 }
    );
  }
}

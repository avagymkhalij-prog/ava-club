"use server";

// Admin student-management server actions:
//  - moveStudent   : transfer an athlete from one class to another
//  - removeStudent : remove an athlete from a class entirely
//  - markDailyAttendance : record per-athlete presence for today's live class
//  - addStudentToClass : manually enroll an existing athlete into a class

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getCodeAdminSession } from "@/lib/admin-auth";
import { tehranDateKey } from "@/lib/tehran";

type ActionResult = { success: boolean; message?: string; error?: string };

function revalidateAll(extra: string[] = []) {
  for (const p of [
    "/admin",
    "/admin/classes",
    "/admin/athletes",
    "/admin/bookings",
    "/admin/attendance",
    "/admin/live",
    "/admin/reports",
    "/dashboard",
    "/classes",
    "/",
  ]) revalidatePath(p);
  for (const p of extra) revalidatePath(p);
}

/** Move an athlete from one class to another (kept CONFIRMED/CONFIRMED). */
export async function moveStudent(
  bookingId: string,
  newClassId: string
): Promise<ActionResult> {
  if (!(await getCodeAdminSession()))
    return { success: false, error: "دسترسی غیرمجاز" };

  const newClassIdTrim = String(newClassId ?? "").trim();
  if (!newClassIdTrim)
    return { success: false, error: "کلاس مقصد را انتخاب کنید." };

  try {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: { id: true, userId: true, classId: true },
    });
    if (!booking) return { success: false, error: "رزرو پیدا نشد." };
    if (booking.classId === newClassIdTrim)
      return { success: false, error: "شاگرد همین الان در این کلاس است." };

    const target = await prisma.class.findUnique({
      where: { id: newClassIdTrim },
      select: { id: true, title: true, capacity: true },
    });
    if (!target) return { success: false, error: "کلاس مقصد پیدا نشد." };

    // Capacity check on the destination class.
    const activeCount = await prisma.booking.count({
      where: { classId: newClassIdTrim, status: { not: "CANCELLED" } },
    });
    if (activeCount >= target.capacity)
      return {
        success: false,
        error: `ظرفیت کلاس «${target.title}» پر است (ظرفیت ${target.capacity}).`,
      };

    const oldBookingId = booking.id;
    const wasConfirmed =
      (
        await prisma.booking.findUnique({
          where: { id: oldBookingId },
          select: { status: true },
        })
      )?.status === "CONFIRMED";

    // Remove from old class, add to new class (unique(userId,classId) may block
    // if a stale booking exists → upsert it).
    await prisma.booking.delete({ where: { id: oldBookingId } });
    await prisma.booking.upsert({
      where: {
        userId_classId: {
          userId: booking.userId,
          classId: newClassIdTrim,
        },
      },
      update: { status: "CONFIRMED" },
      create: {
        userId: booking.userId,
        classId: newClassIdTrim,
        status: "CONFIRMED",
      },
    });
    void wasConfirmed;
  } catch (e) {
    console.error("[admin/moveStudent]", e instanceof Error ? e.message : e);
    return { success: false, error: "خطا در جابه‌جایی شاگرد. دوباره تلاش کنید." };
  }

  revalidateAll();
  return { success: true, message: "شاگرد با موفقیت به کلاس جدید منتقل شد." };
}

/** Remove an athlete from a class (deletes the booking). */
export async function removeStudent(bookingId: string): Promise<ActionResult> {
  if (!(await getCodeAdminSession()))
    return { success: false, error: "دسترسی غیرمجاز" };

  try {
    await prisma.booking.delete({ where: { id: bookingId } });
  } catch (e) {
    console.error("[admin/removeStudent]", e instanceof Error ? e.message : e);
    return { success: false, error: "خطا در حذف شاگرد از کلاس." };
  }

  revalidateAll();
  return { success: true, message: "شاگرد از کلاس حذف شد." };
}

/** Manually enroll an athlete (by national id or user id) into a class. */
export async function addStudentToClass(
  userId: string,
  classId: string
): Promise<ActionResult> {
  if (!(await getCodeAdminSession()))
    return { success: false, error: "دسترسی غیرمجاز" };

  const uid = String(userId ?? "").trim();
  const cid = String(classId ?? "").trim();
  if (!uid || !cid)
    return { success: false, error: "ورزشکار و کلاس هر دو الزامی است." };

  try {
    // Accept either a user id or a national id.
    const user = await prisma.user.findFirst({
      where: { OR: [{ id: uid }, { nationalId: uid }] },
      select: { id: true, name: true },
    });
    if (!user) return { success: false, error: "ورزشکار پیدا نشد." };

    const target = await prisma.class.findUnique({
      where: { id: cid },
      select: { title: true, capacity: true },
    });
    if (!target) return { success: false, error: "کلاس پیدا نشد." };

    const activeCount = await prisma.booking.count({
      where: { classId: cid, status: { not: "CANCELLED" } },
    });
    if (activeCount >= target.capacity)
      return { success: false, error: `ظرفیت کلاس «${target.title}» پر است.` };

    await prisma.booking.upsert({
      where: { userId_classId: { userId: user.id, classId: cid } },
      update: { status: "CONFIRMED" },
      create: { userId: user.id, classId: cid, status: "CONFIRMED" },
    });
  } catch (e) {
    console.error("[admin/addStudentToClass]", e instanceof Error ? e.message : e);
    return { success: false, error: "خطا در ثبت شاگرد در کلاس." };
  }

  revalidateAll();
  return { success: true, message: "شاگرد به کلاس اضافه شد." };
}

/** Record per-athlete daily presence for a class today (Tehran date key). */
export async function markDailyAttendance(
  userId: string,
  classId: string,
  present: boolean,
  slotId?: string | null
): Promise<ActionResult> {
  if (!(await getCodeAdminSession()))
    return { success: false, error: "دسترسی غیرمجاز" };

  const date = tehranDateKey();

  try {
    await prisma.dailyAttendance.upsert({
      where: { userId_classId_date: { userId, classId, date } },
      update: { status: present ? "PRESENT" : "ABSENT" },
      create: {
        userId,
        classId,
        slotId: slotId || null,
        date,
        status: present ? "PRESENT" : "ABSENT",
      },
    });
  } catch (e) {
    console.error("[admin/markDailyAttendance]", e instanceof Error ? e.message : e);
    return { success: false, error: "خطا در ثبت حضور و غیاب." };
  }

  revalidateAll();
  return {
    success: true,
    message: present ? "حضور ثبت شد." : "غیبت ثبت شد.",
  };
}

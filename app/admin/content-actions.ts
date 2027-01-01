"use server";

// Content CRUD server actions for the ultra-simple admin panel.
// Every action: admin-guarded, try/catch-wrapped, always returns valid JSON,
// logs the technical error server-side with a route tag, and revalidates the
// homepage + dashboard so changes appear immediately.

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";

type ActionResult = { success: boolean; message?: string; error?: string };

async function requireAdmin() {
  return getAdminSession();
}

/** Log with a route tag; user sees only the polite Persian message. */
function logError(tag: string, e: unknown) {
  console.error(`[${tag}]`, e instanceof Error ? e.message : e);
}

function revalidateLive() {
  revalidatePath("/admin");
  revalidatePath("/admin/classes");
  revalidatePath("/admin/schedule");
  revalidatePath("/admin/coaches");
  revalidatePath("/admin/athletes");
  revalidatePath("/admin/payments");
  revalidatePath("/");
  revalidatePath("/classes");
  revalidatePath("/dashboard");
}

const DAYS = [
  { value: 0, label: "شنبه" },
  { value: 1, label: "یکشنبه" },
  { value: 2, label: "دوشنبه" },
  { value: 3, label: "سه‌شنبه" },
  { value: 4, label: "چهارشنبه" },
  { value: 5, label: "پنجشنبه" },
  { value: 6, label: "جمعه" },
];

export async function saveClass(formData: FormData): Promise<ActionResult> {
  if (!(await requireAdmin())) return { success: false, error: "دسترسی غیرمجاز" };

  const id = String(formData.get("id") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const trainerId = String(formData.get("trainerId") ?? "").trim();
  const trainerName = String(formData.get("trainerName") ?? "").trim();
  const sessionCount = Number(formData.get("sessionCount") ?? 1);
  const dayType = String(formData.get("dayType") ?? "روزهای زوج").trim();
  const startTime = String(formData.get("startTime") ?? "").trim();
  const endTime = String(formData.get("endTime") ?? "").trim();
  const capacity = Number(formData.get("capacity") ?? 15);
  const price = Number(formData.get("price") ?? 0);

  if (!title) return { success: false, error: "نام کلاس الزامی است." };
  if (!Number.isFinite(sessionCount) || sessionCount < 0)
    return { success: false, error: "تعداد سانس هفتگی نامعتبر است." };

  try {
    const dayTypeOrder: Record<string, number> = {
      "روزهای فرد": 0,
      "روزهای زوج": 1,
      "پنجشنبه و جمعه": 2,
    };
    const data = {
      title,
      description: description || null,
      trainerName,
      trainerId: trainerId || null,
      sessionCount: Math.round(sessionCount),
      dayType: dayType || "روزهای زوج",
      dayOfWeek: dayTypeOrder[dayType] ?? 1,
      startTime: startTime || "ساعت نامشخص",
      endTime: endTime || startTime || "ساعت نامشخص",
      capacity: Number.isFinite(capacity) && capacity > 0 ? Math.round(capacity) : 15,
      price: Number.isFinite(price) && price >= 0 ? Math.round(price) : 0,
    };
    if (id) {
      await prisma.class.update({ where: { id }, data });
    } else {
      const slugBase =
        title.match(/[a-zA-Z]+/)?.[0]?.toLowerCase() || `class-${Date.now()}`;
      await prisma.class.create({
        data: {
          ...data,
          slug: `${slugBase}-${Date.now().toString(36)}`,
          dayType: "روزهای زوج",
          startTime: "ساعت نامشخص",
          endTime: "",
        },
      });
    }
  } catch (e) {
    logError("admin/saveClass", e);
    return { success: false, error: "خطا در ذخیره کلاس. دوباره تلاش کنید." };
  }

  revalidateLive();
  return { success: true, message: id ? "کلاس به‌روزرسانی شد." : "کلاس جدید اضافه شد." };
}

export async function deleteClass(classId: string): Promise<ActionResult> {
  if (!(await requireAdmin())) return { success: false, error: "دسترسی غیرمجاز" };

  try {
    // Bookings cascade-delete with the class (schema: onDelete: Cascade).
    await prisma.class.delete({ where: { id: classId } });
  } catch (e) {
    logError("admin/deleteClass", e);
    return { success: false, error: "خطا در حذف کلاس. دوباره تلاش کنید." };
  }

  revalidateLive();
  return { success: true, message: "کلاس حذف شد." };
}

// ---------- Schedule slots (برنامه هفتگی) ----------

export async function saveSlot(formData: FormData): Promise<ActionResult> {
  if (!(await requireAdmin())) return { success: false, error: "دسترسی غیرمجاز" };

  const id = String(formData.get("id") ?? "").trim();
  const classId = String(formData.get("classId") ?? "").trim();
  const trainerId = String(formData.get("trainerId") ?? "").trim();
  const dayOfWeek = Number(formData.get("dayOfWeek") ?? 0);
  const startTime = String(formData.get("startTime") ?? "").trim();
  const endTime = String(formData.get("endTime") ?? "").trim();
  const rawCapacity = String(formData.get("capacity") ?? "").trim();
  const capacity = rawCapacity === "" ? null : Math.round(Number(rawCapacity));

  if (!classId) return { success: false, error: "انتخاب کلاس الزامی است." };
  if (rawCapacity !== "" && (!Number.isFinite(capacity) || (capacity ?? 0) < 1))
    return { success: false, error: "ظرفیت باید عددی بزرگ‌تر از صفر باشد (خالی = نامحدود)." };
  if (!DAYS.some((d) => d.value === dayOfWeek))
    return { success: false, error: "روز هفته نامعتبر است." };
  if (!startTime) return { success: false, error: "ساعت شروع الزامی است." };

  try {
    const gymClass = await prisma.class.findUnique({
      where: { id: classId },
      select: { title: true },
    });
    if (!gymClass) return { success: false, error: "کلاس انتخاب‌شده پیدا نشد." };

    const trainer = trainerId
      ? await prisma.trainer.findUnique({
          where: { id: trainerId },
          select: { name: true },
        })
      : null;

    const data = {
      classId,
      classTitle: gymClass.title,
      trainerId: trainerId || null,
      trainerName: trainer?.name ?? "",
      dayOfWeek,
      dayLabel: DAYS[dayOfWeek].label,
      startTime,
      endTime: endTime || startTime,
      // null capacity = unlimited; default 15 applied at DB level for new rows.
      ...(capacity !== null ? { capacity } : {}),
    };

    if (id) {
      await prisma.scheduleSlot.update({ where: { id }, data });
    } else {
      await prisma.scheduleSlot.create({ data });
    }
  } catch (e) {
    logError("admin/saveSlot", e);
    return { success: false, error: "خطا در ذخیره تایم. دوباره تلاش کنید." };
  }

  revalidateLive();
  return {
    success: true,
    message: id ? "تایم به‌روزرسانی شد." : "تایم جدید اضافه شد.",
  };
}

export async function deleteSlot(slotId: string): Promise<ActionResult> {
  if (!(await requireAdmin())) return { success: false, error: "دسترسی غیرمجاز" };

  try {
    await prisma.scheduleSlot.delete({ where: { id: slotId } });
  } catch (e) {
    logError("admin/deleteSlot", e);
    return { success: false, error: "خطا در حذف تایم. دوباره تلاش کنید." };
  }

  revalidateLive();
  return { success: true, message: "تایم حذف شد." };
}

// ---------- Coaches (مربیان) ----------

export async function saveTrainer(formData: FormData): Promise<ActionResult> {
  if (!(await requireAdmin())) return { success: false, error: "دسترسی غیرمجاز" };

  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const specialty = String(formData.get("specialty") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const photoUrl = String(formData.get("photoUrl") ?? "").trim();

  if (!name) return { success: false, error: "نام مربی الزامی است." };

  try {
    const data = {
      name,
      specialty: specialty || null,
      bio: bio || null,
      photoUrl: photoUrl || "/images/trainers/trainer-1.svg",
    };
    if (id) {
      await prisma.trainer.update({ where: { id }, data });
    } else {
      await prisma.trainer.create({ data });
    }
  } catch (e) {
    logError("admin/saveTrainer", e);
    return { success: false, error: "خطا در ذخیره مربی. دوباره تلاش کنید." };
  }

  revalidateLive();
  return {
    success: true,
    message: id ? "مربی به‌روزرسانی شد." : "مربی جدید اضافه شد.",
  };
}

export async function deleteTrainer(trainerId: string): Promise<ActionResult> {
  if (!(await requireAdmin())) return { success: false, error: "دسترسی غیرمجاز" };

  try {
    // Classes/slots keep their trainerName text (onDelete: SetNull on the FK).
    await prisma.trainer.delete({ where: { id: trainerId } });
  } catch (e) {
    logError("admin/deleteTrainer", e);
    return { success: false, error: "خطا در حذف مربی. دوباره تلاش کنید." };
  }

  revalidateLive();
  return { success: true, message: "مربی حذف شد." };
}

// ---------- Announcement (club banner) ----------

export async function saveAnnouncement(formData: FormData): Promise<ActionResult> {
  if (!(await requireAdmin())) return { success: false, error: "دسترسی غیرمجاز" };

  const text = String(formData.get("text") ?? "").trim();

  try {
    if (!text) {
      // Empty text = clear/deactivate all announcements.
      await prisma.announcement.updateMany({ data: { active: false } });
    } else if (text.length > 500) {
      return { success: false, error: "متن اعلان حداکثر ۵۰۰ کاراکتر است." };
    } else {
      // Deactivate previous rows, then upsert the single active one.
      await prisma.announcement.updateMany({ data: { active: false } });
      const existing = await prisma.announcement.findFirst({ orderBy: { updatedAt: "desc" } });
      if (existing) {
        await prisma.announcement.update({
          where: { id: existing.id },
          data: { text, active: true },
        });
      } else {
        await prisma.announcement.create({ data: { text, active: true } });
      }
    }
  } catch (e) {
    logError("admin/announcement", e);
    return { success: false, error: "خطا در ذخیره اعلان. دوباره تلاش کنید." };
  }

  revalidateLive();
  return {
    success: true,
    message: text ? "اعلان با موفقیت ذخیره و فعال شد." : "اعلان حذف (غیرفعال) شد.",
  };
}

// ---------- Bookings & payments (ورزشکاران و شهریه‌ها) ----------

export async function updateBookingStatus(
  bookingId: string,
  status: string
): Promise<ActionResult> {
  if (!(await requireAdmin())) return { success: false, error: "دسترسی غیرمجاز" };

  const allowed = ["PENDING", "CONFIRMED", "CANCELLED", "ATTENDED", "NO_SHOW"];
  if (!allowed.includes(status))
    return { success: false, error: "وضعیت نامعتبر است." };

  try {
    await prisma.booking.update({ where: { id: bookingId }, data: { status } });
  } catch (e) {
    logError("admin/updateBookingStatus", e);
    return { success: false, error: "خطا در به‌روزرسانی رزرو." };
  }

  revalidateLive();
  return { success: true, message: "وضعیت رزرو به‌روزرسانی شد." };
}

export async function verifyPayment(
  paymentId: string,
  approve: boolean
): Promise<ActionResult> {
  if (!(await requireAdmin())) return { success: false, error: "دسترسی غیرمجاز" };

  try {
    await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: approve ? "PAID" : "REJECTED",
        ...(approve ? { paidAt: new Date() } : {}),
      },
    });
  } catch (e) {
    logError("admin/verifyPayment", e);
    return { success: false, error: "خطا در به‌روزرسانی پرداخت." };
  }

  revalidateLive();
  return {
    success: true,
    message: approve ? "پرداخت تأیید شد." : "رسید رد شد.",
  };
}

/** One-arg wrappers — serializable server actions for ActionButtons. */
export async function approvePayment(paymentId: string): Promise<ActionResult> {
  return verifyPayment(paymentId, true);
}

export async function rejectPayment(paymentId: string): Promise<ActionResult> {
  return verifyPayment(paymentId, false);
}

export async function confirmBooking(bookingId: string): Promise<ActionResult> {
  return updateBookingStatus(bookingId, "CONFIRMED");
}

export async function cancelBooking(bookingId: string): Promise<ActionResult> {
  return updateBookingStatus(bookingId, "CANCELLED");
}

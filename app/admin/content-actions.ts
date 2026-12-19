"use server";

// Content CRUD server actions for the ultra-simple admin panel.
// Every action: admin-guarded, try/catch-wrapped, always returns valid JSON,
// and revalidates the homepage + dashboard so changes appear immediately.

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/server-session";

type ActionResult = { success: boolean; message?: string; error?: string };

async function requireAdmin() {
  const session = await getSession();
  return session?.role === "ADMIN" ? session : null;
}

function revalidateLive() {
  revalidatePath("/admin");
  revalidatePath("/admin/classes");
  revalidatePath("/admin/schedule");
  revalidatePath("/admin/coaches");
  revalidatePath("/admin/athletes");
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

  if (!title) return { success: false, error: "نام کلاس الزامی است." };
  if (!Number.isFinite(sessionCount) || sessionCount < 0)
    return { success: false, error: "تعداد سانس هفتگی نامعتبر است." };

  try {
    const data = {
      title,
      description: description || null,
      trainerName,
      trainerId: trainerId || null,
      sessionCount: Math.round(sessionCount),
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
  } catch {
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
  } catch {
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

  if (!classId) return { success: false, error: "انتخاب کلاس الزامی است." };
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
    };

    if (id) {
      await prisma.scheduleSlot.update({ where: { id }, data });
    } else {
      await prisma.scheduleSlot.create({ data });
    }
  } catch {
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
  } catch {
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
  } catch {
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
  } catch {
    return { success: false, error: "خطا در حذف مربی. دوباره تلاش کنید." };
  }

  revalidateLive();
  return { success: true, message: "مربی حذف شد." };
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
  } catch {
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
      data: { status: approve ? "PAID" : "UNPAID" },
    });
  } catch {
    return { success: false, error: "خطا در به‌روزرسانی پرداخت." };
  }

  revalidateLive();
  return {
    success: true,
    message: approve ? "پرداخت تأیید شد." : "پرداخت رد شد.",
  };
}

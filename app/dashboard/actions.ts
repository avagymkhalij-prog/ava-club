"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export type BookClassResult =
  | { success: true; message: string }
  | { success: false; error: string };

export async function bookClass(classId: string): Promise<BookClassResult> {
  const session = await getServerSession(authOptions);

  if (!session || !session.user?.id) {
    return {
      success: false,
      error: "برای رزرو کلاس ابتدا وارد حساب خود شوید.",
    };
  }

  const userId = session.user.id;

  const gymClass = await prisma.class.findUnique({ where: { id: classId } });
  if (!gymClass) {
    return { success: false, error: "سانس مورد نظر پیدا نشد." };
  }

  // جلوگیری از رزرو تکراری: کاربر نباید همان سانس را دوباره رزرو کند
  const existing = await prisma.booking.findUnique({
    where: {
      userId_classId: {
        userId,
        classId,
      },
    },
  });
  if (existing && existing.status !== "CANCELLED") {
    return { success: false, error: "شما قبلاً این سانس را رزرو کرده‌اید." };
  }

  // چک ظرفیت: تعداد رزروهای فعال نباید از ظرفیت بیشتر شود
  const activeBookings = await prisma.booking.count({
    where: { classId, status: { not: "CANCELLED" } },
  });
  if (activeBookings >= gymClass.capacity) {
    return { success: false, error: "ظرفیت این سانس تکمیل شده است." };
  }

  if (existing && existing.status === "CANCELLED") {
    // Reactivate a previously cancelled booking
    await prisma.booking.update({
      where: { id: existing.id },
      data: { status: "PENDING" },
    });
  } else {
    await prisma.booking.create({
      data: {
        userId,
        classId,
        status: "PENDING",
      },
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/bookings");
  revalidatePath("/dashboard/book");
  revalidatePath(`/classes/${gymClass.slug ?? ""}`);

  return { success: true, message: "سانس با موفقیت رزرو شد." };
}

/**
 * Submit a manual/in-club payment receipt reference code for the current
 * Persian month. Marks the MONTHLY payment as PENDING verification by an admin.
 */
export async function submitPaymentReceipt(
  refId: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  const session = await getServerSession(authOptions);

  if (!session || !session.user?.id) {
    return { success: false, error: "برای ثبت رسید ابتدا وارد حساب خود شوید." };
  }

  const ref = refId.trim();
  if (!ref) {
    return { success: false, error: "کد رسید را وارد کنید." };
  }
  if (ref.length < 3) {
    return { success: false, error: "کد رسید نامعتبر است." };
  }

  const userId = session.user.id;

  try {
    const monthKey = currentMonthKey();

    // Find the unpaid/pending invoice for the current month, or the most
    // recent active monthly invoice to attach the receipt to.
    const payment =
      (await prisma.payment.findUnique({
        where: {
          userId_plan_month: { userId, plan: "MONTHLY", month: monthKey },
        },
      })) ??
      (await prisma.payment.findFirst({
        where: {
          userId,
          plan: "MONTHLY",
          status: { in: ["UNPAID", "PENDING"] },
        },
        orderBy: { createdAt: "desc" },
      }));

    if (!payment) {
      return {
        success: false,
        error: "فاکتور فعالی برای این ماه وجود ندارد. ابتدا یک کلاس رزرو کنید.",
      };
    }
    if (payment.status === "PAID") {
      return { success: false, error: "این فاکتور قبلاً پرداخت شده است." };
    }

    await prisma.payment.update({
      where: { id: payment.id },
      data: { refId: ref, status: "PENDING" },
    });
  } catch {
    return { success: false, error: "خطا در ثبت رسید. لطفاً دوباره تلاش کنید." };
  }

  revalidatePath("/dashboard");
  return {
    success: true,
    message: "رسید شما ثبت شد و در انتظار تأیید مدیر است.",
  };
}

/** Current Persian month key, e.g. "1404-09" */
export function currentMonthKey(): string {
  const parts = new Intl.DateTimeFormat("en-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === "year")?.value ?? "1404";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

export type SubmitPaymentResult =
  | { success: true; message: string }
  | { success: false; error: string };

/**
 * Submit a manual / in-club payment receipt for the current Jalali month.
 * Creates or updates a PENDING Payment row (bank ref code / receipt note) —
 * the Zarinpal gateway will be wired in later; admin confirms it from
 * /admin/payments.
 */
export async function submitPaymentReceipt(
  formData: FormData
): Promise<SubmitPaymentResult> {
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.id) {
    return { success: false, error: "برای ثبت فیش پرداخت ابتدا وارد حساب خود شوید." };
  }

  const amount = Number(String(formData.get("amount") ?? "").replace(/\D/g, ""));
  const refId = String(formData.get("refId") ?? "").trim();
  if (!amount || amount < 1000) {
    return { success: false, error: "مبلغ پرداخت را به تومان وارد کنید (حداقل ۱٬۰۰۰)." };
  }
  if (!refId) {
    return { success: false, error: "کد رهگیری یا شماره فیش را وارد کنید." };
  }

  const monthKey = currentJalaliMonthKey();
  try {
    await prisma.payment.upsert({
      where: {
        userId_plan_month_key: {
          userId: session.user.id,
          plan: "MONTHLY",
          month: monthKey,
        },
      },
      update: { amount, refId, status: "PENDING" },
      create: {
        userId: session.user.id,
        amount,
        plan: "MONTHLY",
        month: monthKey,
        status: "PENDING",
        refId,
      },
    });
  } catch {
    return { success: false, error: "خطا در ثبت فیش پرداخت. لطفاً بعداً تلاش کنید." };
  }

  revalidatePath("/dashboard");
  return {
    success: true,
    message: "فیش پرداخت شما ثبت شد و در انتظار تأیید مدیر است.",
  };
}

export async function updateProfile(
  formData: FormData
): Promise<{ success: boolean; message?: string; error?: string }> {
  const session = await getServerSession(authOptions);

  if (!session || !session.user?.id) {
    return { success: false, error: "برای ویرایش پروفایل ابتدا وارد حساب خود شوید." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  if (!name) {
    return { success: false, error: "نام نمی‌تواند خالی باشد." };
  }
  if (phone && !/^0\d{10}$/.test(phone)) {
    return { success: false, error: "شماره موبایل معتبر نیست (مثلاً 09121234567)." };
  }

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name,
        ...(phone ? { phone } : {}),
      },
    });
  } catch {
    return { success: false, error: "خطا در به‌روزرسانی پروفایل." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/profile");

  return { success: true, message: "پروفایل با موفقیت به‌روزرسانی شد." };
}

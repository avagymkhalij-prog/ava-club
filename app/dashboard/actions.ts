"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/server-session";import { revalidatePath } from "next/cache";
import { currentJalaliMonthKey } from "@/lib/persian-month";
import { labelFromMonthKey } from "@/lib/zarinpal";
import { normalizeDigits } from "@/lib/normalize-digits";

export type BookClassResult =
  | { success: true; message: string }
  | { success: false; error: string };

export async function bookClass(classId: string): Promise<BookClassResult> {
  const session = await getSession();

  if (!session || !session.id) {
    return {
      success: false,
      error: "برای رزرو کلاس ابتدا وارد حساب خود شوید.",
    };
  }

  const userId = session.id;

  let gymClass: Awaited<ReturnType<typeof prisma.class.findUnique>> = null;
  try {
    gymClass = await prisma.class.findUnique({ where: { id: classId } });
  } catch {
    return { success: false, error: "خطا در دسترسی به پایگاه داده. لطفاً دوباره تلاش کنید." };
  }
  if (!gymClass) {
    return { success: false, error: "سانس مورد نظر پیدا نشد." };
  }

  // جلوگیری از رزرو تکراری: کاربر نباید همان سانس را دوباره رزرو کند
  let existing: Awaited<ReturnType<typeof prisma.booking.findUnique>> = null;
  try {
    existing = await prisma.booking.findUnique({
      where: {
        userId_classId: {
          userId,
          classId,
        },
      },
    });
  } catch {
    return { success: false, error: "خطا در بررسی رزروهای قبلی. لطفاً دوباره تلاش کنید." };
  }
  if (existing && existing.status !== "CANCELLED") {
    return { success: false, error: "شما قبلاً این سانس را رزرو کرده‌اید." };
  }

  // چک ظرفیت: تعداد رزروهای فعال نباید از ظرفیت بیشتر شود
  let activeBookings = 0;
  try {
    activeBookings = await prisma.booking.count({
      where: { classId, status: { not: "CANCELLED" } },
    });
  } catch {
    return { success: false, error: "خطا در بررسی ظرفیت سانس. لطفاً دوباره تلاش کنید." };
  }
  if (activeBookings >= gymClass.capacity) {
    return { success: false, error: "ظرفیت این سانس تکمیل شده است." };
  }

  if (existing && existing.status === "CANCELLED") {
    // Reactivate a previously cancelled booking
    try {
      await prisma.booking.update({
        where: { id: existing.id },
        data: { status: "PENDING" },
      });
    } catch {
      return { success: false, error: "خطا در ثبت رزرو. لطفاً دوباره تلاش کنید." };
    }
  } else {
    try {
      await prisma.booking.create({
        data: {
          userId,
          classId,
          status: "PENDING",
        },
      });
    } catch {
      return { success: false, error: "خطا در ثبت رزرو. لطفاً دوباره تلاش کنید." };
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/bookings");
  revalidatePath("/dashboard/book");
  revalidatePath("/classes");
  revalidatePath(`/classes/${gymClass.slug ?? ""}`);

  return { success: true, message: "سانس با موفقیت رزرو شد." };
}

export type SubmitPaymentResult =
  | { success: true; message: string }
  | { success: false; error: string };

/**
 * Submit a manual / in-club payment receipt for the current Jalali month.
 *
 * Accepts either:
 *   - `refId: string` — receipt/reference code (existing programmatic callers)
 *   - `formData: FormData` — standard form action, with optional `refId` and
 *     `amount` fields (amount defaults to the existing invoice amount).
 *
 * Creates or updates a PENDING Payment row (bank ref code / receipt note) —
 * the Zarinpal gateway will be wired in later; admin confirms it from
 * /admin/payments.
 */
export async function submitPaymentReceipt(
  input: string | FormData
): Promise<SubmitPaymentResult> {
  const session = await getSession();
  const userId = session?.id;
  if (!userId) {
    return { success: false, error: "برای ثبت فیش پرداخت ابتدا وارد حساب خود شوید." };
  }

  // Normalize both calling conventions into a single shape.
  let refId: string;
  let amount: number | null = null;
  if (typeof input === "string") {
    refId = input.trim();
  } else {
    refId = String(input.get("refId") ?? "").trim();
    const rawAmount = String(input.get("amount") ?? "").replace(/\D/g, "");
    if (rawAmount) amount = Number(rawAmount);
  }

  if (!refId) {
    return { success: false, error: "کد رهگیری یا شماره فیش را وارد کنید." };
  }
  if (refId.length < 3) {
    return { success: false, error: "کد رسید نامعتبر است." };
  }
  if (amount !== null && (!amount || amount < 1000)) {
    return { success: false, error: "مبلغ پرداخت را به تومان وارد کنید (حداقل ۱٬۰۰۰)." };
  }

  const monthKey = currentJalaliMonthKey();
  const monthLabel = labelFromMonthKey(monthKey);

  try {
    // STRICT duplicate-payment prevention: any PAID payment for this
    // user+month (online or receipt) blocks a second submission.
    const paid = await prisma.payment.findFirst({
      where: { userId, month: monthKey, status: "PAID" },
    });
    if (paid) {
      return {
        success: false,
        error: "شهریه این ماه قبلاً با موفقیت پرداخت شده است.",
      };
    }
    // Find the invoice for the current month, or the most recent active
    // monthly invoice to attach the receipt to.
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

    if (payment && payment.status === "PAID") {
      return { success: false, error: "این فاکتور قبلاً پرداخت شده است." };
    }

    if (payment) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          refId,
          receiptCode: refId,
          method: "RECEIPT",
          monthLabel,
          status: "PENDING",
          ...(amount !== null ? { amount } : {}),
        },
      });
    } else {
      // No invoice yet (e.g. athlete hasn't booked a class this month).
      // Create one with the given (or minimum) amount so the receipt can be
      // recorded and verified by an admin.
      await prisma.payment.create({
        data: {
          userId,
          amount: amount ?? 0,
          plan: "MONTHLY",
          month: monthKey,
          monthLabel,
          method: "RECEIPT",
          status: "PENDING",
          refId,
          receiptCode: refId,
        },
      });
    }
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
  const session = await getSession();

  if (!session || !session.id) {
    return { success: false, error: "برای ویرایش پروفایل ابتدا وارد حساب خود شوید." };
  }

  const name = String(formData.get("name") ?? "").trim();

  if (!name) {
    return { success: false, error: "نام نمی‌تواند خالی باشد." };
  }

  // Optional profile fields — nationalId is intentionally NOT editable.
  // Numeric fields are normalized from Persian/Arabic digits.
  const optional = (key: string, max = 500) => {
    const v = String(formData.get(key) ?? "").trim();
    return v ? v.slice(0, max) : null;
  };
  const numeric = (key: string, max = 20) =>
    normalizeDigits(optional(key, max) ?? "").trim() || null;

  try {
    await prisma.user
      .update({
        where: { id: session.id },
        data: {
          name: name.slice(0, 120),
          fatherName: optional("fatherName", 120),
          birthDate: optional("birthDate", 40),
          issuePlace: optional("issuePlace", 120),
          job: optional("job", 120),
          phone: numeric("phone"),
          emergencyPhone: numeric("emergencyPhone"),
          address: optional("address"),
          height: numeric("height", 10),
          weight: numeric("weight", 10),
          howFound: optional("howFound"),
          sportsHistory: optional("sportsHistory", 1000),
          medicalHistory: optional("medicalHistory", 1000),
        },
      })
      .catch(() => {
        throw new Error("update failed");
      });
  } catch {
    return { success: false, error: "خطا در به‌روزرسانی پروفایل." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/profile");

  return { success: true, message: "اطلاعات شخصی با موفقیت به‌روزرسانی شد." };
}

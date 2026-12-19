"use server";

// CSV export for admin lists — UTF-8 with BOM so Persian text opens cleanly
// in Microsoft Excel. No external dependencies (RFC 4180 escaping by hand).
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

function csvField(value: unknown): string {
  const s = String(value ?? "");
  // Escape quotes, wrap when containing quote/comma/newline (Excel-friendly)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function csvResponse(filename: string, rows: (string | number | null)[][]): Response {
  const csv =
    "\uFEFF" + // UTF-8 BOM — Excel detects UTF-8 Persian correctly
    rows.map((r) => r.map(csvField).join(",")).join("\r\n");
  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

const FA_MONTH_NAMES = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
];

function monthLabelText(key: string | null): string {
  if (!key) return "";
  const [y, m] = key.split("-");
  const i = (Number(m) || 1) - 1;
  return `${FA_MONTH_NAMES[i % 12] ?? ""} ${y ?? ""}`;
}

/** Export registered athletes: /admin/athletes → دانلود اکسل (CSV) */
export async function exportAthletesCsv(): Promise<Response> {
  const admin = await getAdminSession();
  if (!admin) {
    return Response.json({ ok: false, error: "دسترسی غیرمجاز" }, { status: 403 });
  }

  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 1000,
      select: {
        name: true,
        nationalId: true,
        phone: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
    const rows: (string | number | null)[][] = [
      ["نام", "کد ملی", "تلفن", "ایمیل", "نقش", "تاریخ ثبت‌نام"],
      ...users.map((u) => [
        u.name ?? "",
        u.nationalId,
        u.phone ?? "",
        u.email ?? "",
        u.role === "ADMIN" ? "مدیر" : "ورزشکار",
        new Intl.DateTimeFormat("fa-IR", { dateStyle: "short" }).format(u.createdAt),
      ]),
    ];
    return csvResponse("ava-athletes.csv", rows);
  } catch (e) {
    console.error("[admin/export/athletes] failed:", e instanceof Error ? e.message : e);
    return Response.json({ ok: false, error: "خطا در تولید فایل اکسل." }, { status: 503 });
  }
}

/** Export payments: /admin/payments → دانلود اکسل (CSV) */
export async function exportPaymentsCsv(): Promise<Response> {
  const admin = await getAdminSession();
  if (!admin) {
    return Response.json({ ok: false, error: "دسترسی غیرمجاز" }, { status: 403 });
  }

  try {
    const payments = await prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 1000,
      include: { user: { select: { name: true, nationalId: true } } },
    });
    const STATUS_FA: Record<string, string> = {
      PAID: "پرداخت شده",
      PENDING: "در انتظار تأیید",
      FAILED: "ناموفق",
      REJECTED: "رد شده",
      UNPAID: "پرداخت نشده",
      REFUNDED: "برگشتی",
    };
    const METHOD_FA: Record<string, string> = {
      ZARINPAL: "زرین‌پال",
      RECEIPT: "رسید دستی",
    };
    const rows: (string | number | null)[][] = [
      ["ورزشکار", "کد ملی", "ماه", "مبلغ (تومان)", "روش", "وضعیت", "کد پیگیری/رسید", "تاریخ ثبت", "تاریخ پرداخت"],
      ...payments.map((p) => [
        p.user?.name ?? "",
        p.user?.nationalId ?? "",
        p.monthLabel || monthLabelText(p.month),
        p.amount,
        METHOD_FA[p.method] ?? p.method,
        STATUS_FA[p.status] ?? p.status,
        p.refId ?? p.receiptCode ?? "",
        new Intl.DateTimeFormat("fa-IR", { dateStyle: "short" }).format(p.createdAt),
        p.paidAt
          ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "short" }).format(p.paidAt)
          : "",
      ]),
    ];
    return csvResponse("ava-payments.csv", rows);
  } catch (e) {
    console.error("[admin/export/payments] failed:", e instanceof Error ? e.message : e);
    return Response.json({ ok: false, error: "خطا در تولید فایل اکسل." }, { status: 503 });
  }
}

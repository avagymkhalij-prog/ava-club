import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import {
  signSessionToken,
  getSessionCookieName,
  sessionCookieOptions,
  SESSION_MAX_AGE,
} from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Normalize Persian/Arabic digits (۰-۹ / ٠-٩) to English 0-9 and trim. */
function normalizeNationalId(raw: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  let out = "";
  for (const ch of raw.trim()) {
    const pIdx = persian.indexOf(ch);
    const aIdx = arabic.indexOf(ch);
    if (pIdx !== -1) out += String(pIdx);
    else if (aIdx !== -1) out += String(aIdx);
    else out += ch;
  }
  return out.trim();
}

/** True for Prisma unique-constraint violations (P2002) on any driver. */
function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "P2002"
  );
}

function jsonError(
  error: string,
  status: number,
  detail?: string
): NextResponse {
  return NextResponse.json(
    detail ? { ok: false, error, detail } : { ok: false, error },
    { status }
  );
}

export async function POST(req: Request): Promise<NextResponse> {
  // ---- 1. Parse + validate body (no DB involved) -------------------------
  let body: { name?: unknown; nationalId?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonError("درخواست نامعتبر است.", 400);
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const nationalId =
    typeof body.nationalId === "string"
      ? normalizeNationalId(body.nationalId)
      : "";

  if (name.length < 2) {
    return jsonError("نام و نام خانوادگی باید حداقل ۲ حرف باشد.", 400);
  }
  if (!/^\d{5,15}$/.test(nationalId)) {
    return jsonError("کد ملی باید بین ۵ تا ۱۵ رقم باشد.", 400);
  }

  // ---- 2. DB work — every failure stage returns precise JSON -------------
  let prisma;
  try {
    prisma = await getPrisma();
  } catch (err) {
    // D1 binding / request-context resolution failed.
    console.error("[register] prisma init failed:", err);
    return jsonError(
      "اتصال به دیتابیس برقرار نشد. لطفاً دوباره تلاش کنید.",
      500,
      `DB_CONNECT: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { nationalId },
      select: { id: true },
    });
    if (existing) {
      return jsonError(
        "این کد ملی قبلاً ثبت شده است، لطفاً از بخش ورود وارد شوید",
        409
      );
    }

    const user = await prisma.user.create({
      data: { name, nationalId, role: "MEMBER" },
      select: {
        id: true,
        name: true,
        nationalId: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    // ---- 3. Sign the lightweight session JWT (NEXTAUTH_SECRET via lib/env)
    let token: string;
    try {
      token = await signSessionToken({
        id: user.id,
        name: user.name,
        nationalId: user.nationalId,
        email: user.email,
        phone: user.phone,
        role: user.role === "ADMIN" ? "ADMIN" : "MEMBER",
      });
    } catch (signErr) {
      // Secret resolution / jose signing failure — precise stage, never a crash.
      console.error("[register] session signing failed:", signErr);
      return jsonError(
        "خطا در ایجاد نشست. لطفاً دوباره تلاش کنید.",
        500,
        `SESSION_SIGN: ${signErr instanceof Error ? signErr.message : String(signErr)
        }`
      );
    }

    const res = NextResponse.json({ ok: true, user }, { status: 201 });
    res.cookies.set(getSessionCookieName(), token, {
      ...sessionCookieOptions(),
      maxAge: SESSION_MAX_AGE,
    });
    return res;
  } catch (err) {
    console.error("[register] failed:", err);

    // The pre-check above can race with a concurrent signup — map the unique
    // constraint violation to the same friendly 409 instead of a 500.
    if (isUniqueViolation(err)) {
      return jsonError(
        "این کد ملی قبلاً ثبت شده است، لطفاً از بخش ورود وارد شوید",
        409
      );
    }

    return jsonError(
      "خطا در ثبت‌نام. لطفاً دوباره تلاش کنید.",
      500,
      `DB_WRITE: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

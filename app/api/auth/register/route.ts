import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import {
  signSessionToken,
  getSessionCookieName,
  sessionCookieOptions,
  SESSION_MAX_AGE,
  type SessionUser,
} from "@/lib/session";
import { normalizeNationalId, isValidNationalId } from "@/lib/national-id";
import { normalizeDigits } from "@/lib/normalize-digits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(error: string, status: number, detail?: string) {
  return NextResponse.json(
    detail ? { ok: false, error, detail } : { ok: false, error },
    { status }
  );
}

/** Trimmed string from an unknown JSON value, or "" for anything else. */
function str(v: unknown, maxLength = 300): string {
  const s = typeof v === "string" ? v.trim() : "";
  return s.slice(0, maxLength);
}

export async function POST(req: Request): Promise<Response> {
  // ---- 1. Parse + validate body (no DB involved) -------------------------
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("درخواست نامعتبر است.", 400);
  }

  const name = str(body.name, 120);
  const nationalId =
    typeof body.nationalId === "string" ? normalizeNationalId(body.nationalId) : "";

  if (name.length < 2) {
    return jsonError("نام و نام خانوادگی باید حداقل ۲ حرف باشد.", 400);
  }
  if (!isValidNationalId(nationalId)) {
    return jsonError("کد ملی باید بین ۵ تا ۱۵ رقم باشد.", 400);
  }

  // Optional profile fields — Persian/Arabic digits normalized on the
  // numeric ones (phone/emergencyPhone/height/weight), plain trim elsewhere.
  const fatherName = str(body.fatherName, 120) || null;
  const birthDate = str(body.birthDate, 40) || null;
  const issuePlace = str(body.issuePlace, 120) || null;
  const job = str(body.job, 120) || null;
  const phone = str(body.phone, 20)
    ? normalizeDigits(str(body.phone, 20))
    : null;
  const emergencyPhone = str(body.emergencyPhone, 20)
    ? normalizeDigits(str(body.emergencyPhone, 20))
    : null;
  const address = str(body.address, 500) || null;
  const height = str(body.height, 10) ? normalizeDigits(str(body.height, 10)) : null;
  const weight = str(body.weight, 10) ? normalizeDigits(str(body.weight, 10)) : null;
  const howFound = str(body.howFound, 500) || null;
  const sportsHistory = str(body.sportsHistory, 1000) || null;
  const medicalHistory = str(body.medicalHistory, 1000) || null;

  // ---- 2. DB write — every failure stage returns precise JSON ------------
  try {
    const prisma = await getPrisma();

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
      data: {
        name,
        nationalId,
        role: "MEMBER",
        fatherName,
        birthDate,
        issuePlace,
        job,
        phone,
        emergencyPhone,
        address,
        height,
        weight,
        howFound,
        sportsHistory,
        medicalHistory,
      },
      select: {
        id: true,
        name: true,
        nationalId: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    // ---- 3. Sign the session JWT (NEXTAUTH_SECRET via lib/env) ----------
    const sessionUser: SessionUser = {
      id: user.id,
      name: user.name,
      nationalId: user.nationalId,
      email: user.email,
      phone: user.phone,
      role: user.role === "ADMIN" ? "ADMIN" : "MEMBER",
    };
    const token = await signSessionToken(sessionUser);

    // Same protocol-aware cookie handling as /api/auth/login.
    const protocol = new URL(req.url).protocol;
    const res = NextResponse.json({ ok: true, user }, { status: 201 });
    res.cookies.set(
      getSessionCookieName(protocol),
      token,
      { ...sessionCookieOptions(protocol), maxAge: SESSION_MAX_AGE }
    );
    return res;
  } catch (err) {
    console.error("[register] failed:", err);

    // The pre-check can race with a concurrent signup — map the unique
    // constraint violation to the same friendly 409 instead of a 500.
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2002"
    ) {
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

import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Minimal endpoint used right after password login/registration to fetch the
 * user's id/name/role so the client can call createSession() and receive the
 * HTTP-only NextAuth-compatible session cookie.
 *
 * NOTE: this intentionally does NOT expose the passwordHash. In a later
 * hardening step this should be merged into the sign-in flow itself (cookie
 * set server-side in the same action that validates the password) so the
 * phone lookup is never exposed without a credential check.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const phone = (searchParams.get("phone") ?? "").trim();

  if (!/^09\d{9}$/.test(phone)) {
    return Response.json({ error: "شماره موبایل معتبر نیست." }, { status: 400 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { phone },
      select: { id: true, name: true, phone: true, role: true },
    });

    if (!user) {
      return Response.json({ error: "کاربر پیدا نشد." }, { status: 404 });
    }

    return Response.json(user);
  } catch (error) {
    console.error(
      "[api/auth/me] DB query failed:",
      error instanceof Error ? error.message : error
    );
    return Response.json({ error: "خطا در دریافت اطلاعات کاربر." }, { status: 503 });
  }
}

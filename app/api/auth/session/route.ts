import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/auth/session → { user: {...} | null } — ALWAYS JSON, never HTML.
 * Reads + verifies the signed cookie; a bad cookie is just "logged out".
 */
export async function GET(req: Request): Promise<Response> {
  try {
    const cookie = req.headers.get("cookie") ?? "";
    const user = await getSessionFromRequest(
      new Request("http://local", { headers: { cookie } })
    );
    return NextResponse.json(
      {
        user: user
          ? {
            id: user.id,
            name: user.name,
            nationalId: user.nationalId,
            email: user.email,
            phone: user.phone,
            role: user.role,
          }
          : null,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[session] read failed:", err);
    // Even on internal errors the session read degrades to logged-out JSON.
    return NextResponse.json({ user: null }, { status: 200 });
  }
}

/** POST /api/auth/session (some clients POST) → same JSON shape. */
export async function POST(req: Request): Promise<Response> {
  return GET(req);
}

/** DELETE /api/auth/session → clears the session cookie (both names, to be
 * safe across protocol switches between preview and production). */
export async function DELETE(req: Request): Promise<Response> {
  const protocol = new URL(req.url).protocol;
  const res = NextResponse.json({ ok: true }, { status: 200 });
  for (const name of ["ava-session", "__Secure-ava-session"]) {
    res.cookies.set(name, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
      secure: name.startsWith("__Secure-") && protocol === "https:",
    });
  }
  return res;
}

import { NextResponse } from "next/server";
import {
  getSessionFromRequest,
  getSessionCookieName,
} from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<Record<string, string[]>> };

/**
 * Custom auth catch-all (replaces next-auth's [...nextauth] handler).
 *
 * GET  /api/auth/session      → { user: {...} | null } — ALWAYS JSON, never HTML.
 * POST /api/auth/session      → same (some clients POST).
 * POST /api/auth/signout      → clears the session cookie, returns { ok: true }.
 *
 * Anything else → 404 JSON. Every branch is wrapped so no DB/crypto hiccup
 * can ever escape as an opaque "500 Internal Server Error." HTML page.
 */
async function guardedHandler(
  request: Request,
  context: RouteContext
): Promise<Response> {
  const { params } = context;
  const resolved = await params;
  const action = (resolved?.nextauth ?? []).join("/");

  try {
    if (action === "session") {
      const user = await getSessionFromRequest(request);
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
    }

    if (action === "signout" && request.method === "POST") {
      const res = NextResponse.json({ ok: true }, { status: 200 });
      res.cookies.set(getSessionCookieName(), "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      return res;
    }

    return NextResponse.json(
      { ok: false, error: "یافت نشد." },
      { status: 404 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[auth] handler failed:", message);
    // Even on internal errors, session reads degrade gracefully to logged-out.
    return NextResponse.json(
      { user: null, error: "خطای سرور در سرویس احراز هویت." },
      { status: 200 }
    );
  }
}

export { guardedHandler as GET, guardedHandler as POST };

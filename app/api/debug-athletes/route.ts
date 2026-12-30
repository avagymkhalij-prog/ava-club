import { NextResponse } from "next/server";
import { getSession } from "@/lib/server-session";
import { isAdminUser } from "@/lib/admin-auth";
import React from "react";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** TEMP DEBUG route — renders /admin/athletes' component and returns the error. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, step: "no-session" });
  if (!(await isAdminUser(session))) {
    return NextResponse.json({ ok: false, step: "not-admin" });
  }

  try {
    const { default: AdminAthletesPage } = await import(
      "@/app/admin/athletes/page"
    );
    const { renderToReadableStream } = await import("react-dom/server");
    const el = React.createElement(AdminAthletesPage);
    const stream = await renderToReadableStream(el);
    let html = "";
    const reader = stream.getReader();
    for (; ;) {
      const { done, value } = await reader.read();
      if (done) break;
      html += new TextDecoder().decode(value);
    }
    return NextResponse.json({
      ok: true,
      length: html.length,
      sample: html.slice(0, 300),
    });
  } catch (e) {
    return NextResponse.json({
      ok: false,
      error: e instanceof Error ? e.message : String(e),
      stack: e instanceof Error ? (e.stack ?? "").slice(0, 2000) : "",
    });
  }
}

/**
 * Cloudflare/OpenNext-safe environment access.
 *
 * On Cloudflare Pages (OpenNext `_worker.js`), `process.env` is populated from
 * the worker's `env` binding object only *inside* request scope
 * (`.open-next/cloudflare/init.js` → `populateProcessEnv()`). Values that are
 * NOT strings on the env object (D1 bindings, KV namespaces, …) are skipped,
 * and secrets set in the Pages dashboard ARE included — but only after the
 * first request of that isolate has been initialized. Any code that reads
 * `process.env.NEXTAUTH_SECRET` at module-evaluation time (before the worker
 * has handled a request) gets `undefined`, which is exactly why NextAuth
 * throws `MissingSecret` and `/api/auth/session` returned an opaque 500 HTML
 * page in production.
 *
 * These helpers read the value lazily, falling back to the live Cloudflare
 * request context when `process.env` hasn't been populated yet.
 */

type CloudflareEnv = Record<string, unknown>;

function readFromCloudflareContext(): CloudflareEnv | undefined {
  try {
    // Symbol.for("__cloudflare-context__") — same key OpenNext uses.
    const ctx = (globalThis as Record<symbol, unknown>)[
      Symbol.for("__cloudflare-context__")
    ] as { env?: CloudflareEnv } | undefined;
    return ctx?.env;
  } catch {
    return undefined;
  }
}

/**
 * Read an env var from `process.env`, falling back to the Cloudflare request
 * context `env` binding (both string secrets and plain values).
 */
export function getEnv(name: string): string | undefined {
  const direct = process.env[name];
  if (direct !== undefined && direct !== "") return direct;
  const env = readFromCloudflareContext();
  const value = env?.[name];
  return typeof value === "string" && value !== "" ? value : undefined;
}

/**
 * Build-time env fallback (`.env` values OpenNext compiled into the worker).
 * `process.env` and the request-context bindings above are authoritative;
 * this covers only code that runs before `populateProcessEnv()` merges the
 * snapshot into `process.env` (first request of an isolate, edge middleware).
 */
/**
 * Secret 10-digit admin access code (کد ورود مدیر). Resolved lazily per
 * request like every other secret. Unset/empty ⇒ admin code login DISABLED
 * (the login route falls through to the normal National ID flow).
 */
export async function getAdminAccessCode(): Promise<string | undefined> {
  // 1. Live Cloudflare request context — where Pages dashboard secrets live.
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const ctx = getCloudflareContext() as unknown as
      | { env?: Record<string, unknown> }
      | Promise<{ env?: Record<string, unknown> }>;
    const resolved = ctx instanceof Promise ? await ctx : ctx;
    const envObj = (resolved as { env?: Record<string, unknown> } | undefined)
      ?.env;
    const fromCtx = envObj?.ADMIN_ACCESS_CODE;
    if (typeof fromCtx === "string" && fromCtx.trim() !== "") {
      return fromCtx.trim();
    }
  } catch {
    // no cloudflare context (local node dev) — fall through
  }

  // 2. process.env / build-time snapshot.
  const fromEnv =
    getEnv("ADMIN_ACCESS_CODE") ?? getBuildTimeEnv("ADMIN_ACCESS_CODE");
  const trimmed = fromEnv?.trim();
  return trimmed && trimmed !== "" ? trimmed : undefined;
}

export function getBuildTimeEnv(name: string): string | undefined {
  const fromProcess = getEnv(name);
  if (fromProcess !== undefined) return fromProcess;
  try {
    const mod = (
      globalThis as Record<string, unknown>
    ).__AVA_OPENNEXT_ENV__ as Record<string, string> | undefined;
    const value = mod?.[name];
    return typeof value === "string" && value !== "" ? value : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The NextAuth / session-JWT secret. Resolution order:
 *   process.env.NEXTAUTH_SECRET → process.env.AUTH_SECRET →
 *   Cloudflare request-context NEXTAUTH_SECRET/AUTH_SECRET →
 *   OpenNext build-time snapshot → safe static fallback.
 *
 * The final fallback means a missing secret can never crash auth endpoints
 * with an unhandled throw (the historical cause of opaque 500s on
 * /api/auth/session) — rotate it in production instead.
 */
const FALLBACK_AUTH_SECRET = "ava-club-fallback-secret-change-in-prod";

let warnedSecretFallback = false;

export function getAuthSecret(): string {
  const secret =
    getEnv("NEXTAUTH_SECRET") ??
    getEnv("AUTH_SECRET") ??
    getBuildTimeEnv("NEXTAUTH_SECRET") ??
    getBuildTimeEnv("AUTH_SECRET");

  if (secret) return secret;

  // Clear one-time warning when running on the static fallback — a real
  // NEXTAUTH_SECRET must be set in the Cloudflare Pages dashboard.
  if (!warnedSecretFallback) {
    warnedSecretFallback = true;
    console.warn(
      "[auth] WARNING: NEXTAUTH_SECRET is not set — falling back to the " +
        "built-in development secret. Set it via: " +
        "npx wrangler pages secret put NEXTAUTH_SECRET"
    );
  }
  return FALLBACK_AUTH_SECRET;
}

/**
 * NEXTAUTH_URL with a safe fallback to the incoming request origin/host.
 * Never undefined in request scope: reads NEXTAUTH_URL, then the Cloudflare
 * request context, then derives the origin from Next.js request headers.
 */
export async function getAuthUrl(): Promise<string> {
  const configured =
    getEnv("NEXTAUTH_URL") ?? getBuildTimeEnv("NEXTAUTH_URL");
  if (configured) return configured.replace(/\/$/, "");
  try {
    const { headers } = await import("next/headers");
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
    if (host) {
      const proto =
        h.get("x-forwarded-proto") ??
        (host.startsWith("localhost") || host.startsWith("127.")
          ? "http"
          : "https");
      return `${proto}://${host}`;
    }
  } catch {
    // not in request scope (e.g. cron/build) — fall through
  }
  return "http://localhost:3000";
}

/**
 * D1 binding from the live Cloudflare request context.
 */
export function getD1Binding(): unknown {
  const env = readFromCloudflareContext();
  return env?.DB;
}

/**
 * Admin national-ID allowlist.
 *
 * Env variable: ADMIN_NATIONAL_IDS — comma-separated national IDs (کد ملی)
 * of the gym manager(s), e.g. `ADMIN_NATIONAL_IDS=0012345678,0987654321`.
 * Comparison is done against the NORMALIZED id (Persian/Arabic digits →
 * ASCII, trimmed), so set the same plain-digit value in the dashboard.
 *
 * Resolution order (same as the auth secret, so it works identically on
 * Cloudflare Pages runtime, Node dev and edge middleware):
 *   process.env.ADMIN_NATIONAL_IDS → Cloudflare request-context env →
 *   OpenNext build-time snapshot.
 *
 * If unset, the allowlist is empty and admin status is decided purely by
 * the User.role = "ADMIN" row in D1 (backwards-compatible behaviour).
 */
export function getAdminNationalIds(): string[] {
  const raw =
    getEnv("ADMIN_NATIONAL_IDS") ?? getBuildTimeEnv("ADMIN_NATIONAL_IDS");
  if (!raw) return [];
  return raw
    .split(",")
    .map((id) => id.replace(/[۰-۹٠-٩]/g, (d) =>
      String("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    )
    .map((id) => id.trim())
    .filter(Boolean);
}

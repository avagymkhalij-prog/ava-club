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
 * The NextAuth / session-JWT secret. Throws loudly (instead of silently
 * signing tokens with a public default) when it is not configured in
 * production.
 */
export function getAuthSecret(): string {
  const secret =
    getEnv("NEXTAUTH_SECRET") ??
    getEnv("AUTH_SECRET") ??
    getBuildTimeEnv("NEXTAUTH_SECRET") ??
    getBuildTimeEnv("AUTH_SECRET");
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "NEXTAUTH_SECRET is not set. Add it to the Cloudflare Pages environment variables."
    );
  }
  return "ava-club-development-secret-change-me";
}

/**
 * D1 binding from the live Cloudflare request context.
 */
export function getD1Binding(): unknown {
  const env = readFromCloudflareContext();
  return env?.DB;
}

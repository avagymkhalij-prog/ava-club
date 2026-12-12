import { PrismaClient } from "@prisma/client";
import { PrismaD1 } from "@prisma/adapter-d1";
import { getD1Binding } from "@/lib/env";

/**
 * Prisma 7 driver adapters:
 * - Cloudflare Pages / Edge → PrismaD1 with the D1 binding
 * - Local dev / Node → PrismaLibSql against the local SQLite file
 *
 * NOTE: `@prisma/adapter-libsql` (and its `libsql` dependency) load a native
 * module that cannot even be *imported* inside the Cloudflare workerd runtime
 * ("Neon: unsupported Linux architecture"). That import MUST stay lazy so the
 * libsql adapter is only ever loaded on the Node.js runtime.
 */

type Env = { DB?: unknown };

const DATABASE_URL =
  process.env.DATABASE_URL?.replace("file:./", "file:./prisma/") ??
  "file:./prisma/dev.db";

let cachedClient: PrismaClient | undefined;
let creating: Promise<PrismaClient> | undefined;

/**
 * Build the D1-backed client. Called lazily per-request context.
 */
export function getPrismaWithD1(env: unknown): PrismaClient {
  const db = (env as Env).DB;
  if (!db) {
    throw new Error(
      "D1 binding `DB` not found. Check wrangler.toml and your Pages deployment."
    );
  }
  if (!cachedClient) {
    const adapter = new PrismaD1(db as never);
    cachedClient = new PrismaClient({ adapter });
  }
  return cachedClient;
}

/**
 * Detect the Cloudflare Workers/Pages runtime. OpenNext's `cloudflare-node`
 * wrapper runs the Next server inside workerd, so `navigator.userAgent` is
 * "Cloudflare-Workers"; `wrangler pages dev` exposes CF_PAGES=1 and
 * `getCloudflareContext()` is populated by the OpenNext init shim.
 */
function isCloudflareRuntime(): boolean {
  return (
    process.env.NEXT_RUNTIME === "edge" ||
    process.env.CF_PAGES === "1" ||
    process.env.CLOUDFLARE === "1" ||
    getD1Binding() !== undefined ||
    (typeof navigator !== "undefined" &&
      /workerd|Cloudflare/i.test(navigator.userAgent ?? ""))
  );
}

async function createPrisma(): Promise<PrismaClient> {
  if (isCloudflareRuntime()) {
    // Preferred path: the OpenNext request context already exposes `env`.
    const d1 = getD1Binding();
    if (d1) return getPrismaWithD1({ DB: d1 });

    try {
      // Load the OpenNext helper lazily so Node-only dev never touches it.
      const opennext = await import("@opennextjs/cloudflare");
      let env: unknown;
      try {
        // Preferred: async variant — works inside Server Actions, where the
        // synchronous ALS-based context may not be reachable.
        const ctx = await opennext.getCloudflareContext({ async: true });
        env = ctx.env;
      } catch {
        // Fallback: synchronous variant (route handlers / RSC render).
        env = opennext.getCloudflareContext().env;
      }
      return getPrismaWithD1(env);
    } catch (err) {
      // Fallback for non-OpenNext setups (@cloudflare/next-on-pages).
      const helper = (globalThis as Record<string, unknown>)
        .__nextOnPagesgetRequestContext as
        | (() => { env: Env })
        | undefined;

      if (helper) {
        return getPrismaWithD1(helper().env);
      }
      throw new Error(
        "Cloudflare request context is not available: " +
        (err instanceof Error ? err.message : String(err))
      );
    }
  }

  // Standard Node.js PrismaClient (libSQL adapter → local SQLite in dev).
  // Lazy import: bundling `libsql` (native binding) into the Workers bundle
  // makes every server-rendered route crash on Cloudflare Pages.
  const { PrismaLibSql } = await import("@prisma/adapter-libsql");
  const adapter = new PrismaLibSql({ url: DATABASE_URL } as never);
  return new PrismaClient({ adapter });
}

/**
 * Await the real PrismaClient. Every access point (pages, route handlers,
 * server actions) awaits this before touching the DB — never rely on a
 * synchronous proxy placeholder, which cannot forward model delegates like
 * `prisma.user` or `prisma.$transaction` correctly and crashes at runtime
 * ("prisma.class.findMany is not a function") on Cloudflare.
 */
export async function getPrisma(): Promise<PrismaClient> {
  if (cachedClient) return cachedClient;
  if (!creating) {
    creating = createPrisma()
      .then((client) => {
        cachedClient = client;
        return client;
      })
      .catch((err) => {
        // Allow a retry on the next request instead of caching the failure.
        creating = undefined;
        throw err;
      });
  }
  return creating;
}

/**
 * A Proxy that forwards EVERY property — including nested model delegates —
 * to the real client once it resolves. Using `Reflect.get(target, prop)` on
 * the resolved client keeps `prisma.user`, `prisma.class`,
 * `prisma.$transaction`, ... working, unlike the previous hand-rolled
 * wrapper that replaced model objects with plain async functions.
 *
 * Everything returned is a bound async function or a sub-proxy, so callers
 * `await prisma.user.findUnique(...)` as usual.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    try {
    // Cache the model-delegate sub-proxy so `prisma.class` is the SAME object
    // every time — a fresh Proxy per access breaks identity checks inside
    // Prisma's client internals and can surface as
    // "prisma.class.findMany is not a function" on Cloudflare.
    let cachedModel: unknown;
    return async (...args: unknown[]) => {
      const client = await getPrisma();
      const value = Reflect.get(client as unknown as object, prop, client);
      if (typeof value === "function") {
        return (value as (...a: unknown[]) => unknown).bind(client)(...args);
      }
      // Model delegates are objects; wrap their methods too so
      // `prisma.user.findUnique(...)` works through one await hop.
      if (value && typeof value === "object") {
        // Model delegate (e.g. prisma.user) — proxy its methods so
        // prisma.user.findUnique(...) resolves against the live client.
        const model = value as Record<string, unknown>;
        if (!cachedModel) {
          cachedModel = new Proxy(model, {
            get(_subTarget, subProp) {
              return async (...subArgs: unknown[]) => {
                const fresh = await getPrisma();
                const freshModel = Reflect.get(
                  fresh as unknown as object,
                  prop,
                  fresh as unknown as object
                ) as Record<string, unknown>;
                const fn = freshModel[subProp as string];
                return typeof fn === "function"
                  ? (fn as (...a: unknown[]) => unknown).bind(freshModel)(...subArgs)
                  : Reflect.get(freshModel, subProp);
              };
            },
          });
        }
        return cachedModel;
      }
      return value;
    };
    } catch (err) {
      // Never throw synchronously out of the proxy getter: a sync throw at
      // module-evaluation / property-access time crashes the whole worker
      // isolate (HTML 500 on every route). Convert it into a rejected promise
      // so the awaiting caller's try/catch handles it instead.
      console.error(
        "[prisma] proxy access failed:",
        err instanceof Error ? err.message : err
      );
      return async () => {
        throw err;
      };
    }
  },
});

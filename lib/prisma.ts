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

/**
 * Resolve the D1 database binding from the live Cloudflare request context.
 * Resolution order (all lazy — the worker env is only populated inside request
 * scope on Cloudflare Pages + OpenNext):
 *   1. `lib/env.ts` global-symbol read (set by OpenNext's ALS init shim)
 *   2. `getCloudflareContext({ async: true })` (works inside Server Actions)
 *   3. `getCloudflareContext()` sync (route handlers / RSC render)
 */
async function resolveD1(): Promise<unknown> {
  const direct = getD1Binding();
  if (direct) return direct;

  const opennext = await import("@opennextjs/cloudflare");
  try {
    const ctx = await opennext.getCloudflareContext({ async: true });
    const db = (ctx?.env as Env | undefined)?.DB;
    if (db) return db;
  } catch {
    // fall through to the sync variant
  }
  try {
    const ctx = opennext.getCloudflareContext();
    const db = (ctx?.env as Env | undefined)?.DB;
    if (db) return db;
  } catch {
    // fall through to the error below
  }
  return undefined;
}

async function createPrisma(): Promise<PrismaClient> {
  if (isCloudflareRuntime()) {
    // Preferred path: resolve the D1 binding from the live request context.
    const d1 = await resolveD1();
    if (d1) return getPrismaWithD1({ DB: d1 });

    // Last-resort helper for non-OpenNext setups (@cloudflare/next-on-pages).
    const helper = (globalThis as Record<string, unknown>)
      .__nextOnPagesgetRequestContext as
      | (() => { env: Env })
      | undefined;

    if (helper) {
      return getPrismaWithD1(helper().env);
    }
    throw new Error(
      "Cloudflare request context is not available — D1 binding `DB` could not be resolved"
    );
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
const delegateCache = new Map<string, unknown>();

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const key = String(prop);

    // Model delegates (prisma.user, prisma.class, …) are cached PER NAME so
    // `prisma.user` is the SAME object every time — a fresh Proxy per access
    // breaks identity checks inside Prisma's client internals.
    if (!delegateCache.has(key)) {
      delegateCache.set(
        key,
        new Proxy(() => {}, {
          get(_subTarget, subProp) {
            // Nested access inside a delegate (prisma.user.findUnique) returns
            // a plain async function that awaits the real client. Functions
            // and objects alike are resolved lazily — nothing throws
            // synchronously at property-access time.
            return async (...args: unknown[]) => {
              const client = await getPrisma();
              const model = Reflect.get(
                client as unknown as object,
                prop,
                client as unknown as object
              ) as Record<string, unknown>;
              const fn = model[subProp as string];
              if (typeof fn === "function") {
                return (fn as (...a: unknown[]) => unknown).bind(model)(...args);
              }
              return fn;
            };
          },
          // Make the delegate itself callable (covers prisma.$transaction use
          // through a stale reference and keeps `typeof prisma.x === "object"`).
          apply(_subTarget, _thisArg, args) {
            return (async () => {
              const client = await getPrisma();
              const fn = Reflect.get(
                client as unknown as object,
                prop,
                client as unknown as object
              ) as unknown;
              if (typeof fn === "function") {
                return (fn as (...a: unknown[]) => unknown).bind(client)(...args);
              }
              return fn;
            })();
          },
        })
      );
    }
    return delegateCache.get(key);
  },
});

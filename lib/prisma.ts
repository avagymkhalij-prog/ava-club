import { PrismaClient } from "@prisma/client";
import { PrismaD1 } from "@prisma/adapter-d1";

/**
 * Prisma 7 uses driver adapters:
 * - Cloudflare Pages / Edge → PrismaD1 with the D1 binding
 * - Local dev / Node → PrismaLibSql against the local SQLite file
 *
 * NOTE: `@prisma/adapter-libsql` (and its `libsql` dependency) load a native
 * module that cannot even be *imported* inside the Cloudflare workerd runtime
 * ("Neon: unsupported Linux architecture"). The import below MUST stay lazy
 * so the libsql adapter is only ever loaded on the Node.js runtime.
 */

type Env = { DB?: unknown };

const DATABASE_URL =
  process.env.DATABASE_URL?.replace("file:./", "file:./prisma/") ??
  "file:./prisma/dev.db";

let cachedNodeClient: PrismaClient | undefined;
let cachedEdgeClient: PrismaClient | undefined;

/**
 * For Cloudflare Pages Functions. Called lazily per-request context.
 * Usage in a route handler:
 *   import { getRequestContext } from "@cloudflare/next-on-pages";
 *   const prisma = getPrismaWithD1(getRequestContext().env);
 */
export function getPrismaWithD1(env: unknown): PrismaClient {
  const db = (env as Env).DB;
  if (!db) {
    throw new Error(
      "D1 binding `DB` not found. Check wrangler.toml and your Pages deployment."
    );
  }
  if (!cachedEdgeClient) {
    const adapter = new PrismaD1(db as never);
    cachedEdgeClient = new PrismaClient({ adapter });
  }
  return cachedEdgeClient;
}

async function createPrisma(): Promise<PrismaClient> {
  // Detect the Cloudflare Workers/Pages runtime. OpenNext sets CLOUDFLARE=1
  // when the app runs inside the workerd `_worker.js` bundle on Cloudflare Pages.
  const isCloudflare =
    process.env.NEXT_RUNTIME === "edge" ||
    process.env.CF_PAGES === "1" ||
    process.env.CLOUDFLARE === "1" ||
    // workerd sandboxes also expose `navigator.userAgent` containing "Cloudflare";
    // belt-and-braces so an edge build never takes the libsql path.
    (typeof navigator !== "undefined" && /workerd|Cloudflare/i.test(navigator.userAgent ?? ""));

  if (isCloudflare) {
    // @opennextjs/cloudflare exposes the request context synchronously via
    // getCloudflareContext() inside request scope (dynamic server components
    // and route handlers run in request scope).
    try {
      // Load the OpenNext helper lazily so Node-only dev never touches it.
      // getCloudflareContext() is synchronous inside request scope.
      const opennext = await import("@opennextjs/cloudflare");
      return getPrismaWithD1(opennext.getCloudflareContext().env);
    } catch (err) {
      // Fallback for non-OpenNext setups (@cloudflare/next-on-pages).
      const helper = (
        globalThis as Record<string, unknown>
      ).__nextOnPagesgetRequestContext as (() => { env: Env }) | undefined;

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
  if (!cachedNodeClient) {
    const { PrismaLibSql } = await import("@prisma/adapter-libsql");
    const adapter = new PrismaLibSql({ url: DATABASE_URL } as never);
    cachedNodeClient = new PrismaClient({ adapter });
  }
  return cachedNodeClient;
}

// Reuse a single PrismaClient instance across hot reloads in development
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Lazily create the client on first property access (never at module load),
// so build-time static analysis never triggers the Cloudflare-context error.
// The proxy get() trap is sync, so an async creation path returns a promise
// that is cached and awaited before the proxy is re-pointed at the client.
function getPrisma(): PrismaClient {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;
  const pending = createPrisma();
  // Synchronously create a proxy that awaits the pending promise on access.
  // This is only exercised during the tiny window before the client resolves.
  const placeholder = new Proxy({} as PrismaClient, {
    get(_t, prop) {
      return async (...args: unknown[]) => {
        const client = (await pending) as unknown as Record<string | symbol, unknown>;
        const value = client[prop];
        return typeof value === "function" ? value.bind(client)(...args) : value;
      };
    },
  });
  globalForPrisma.prisma = placeholder;
  void pending.then((client) => {
    globalForPrisma.prisma = client;
  });
  return placeholder;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrisma() as unknown as Record<string | symbol, unknown>;
    const value = client[prop as string];
    return typeof value === "function" ? value.bind(client) : value ?? Reflect.get(client, prop, receiver);
  },
});

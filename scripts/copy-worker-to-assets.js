/**
 * Copies the OpenNext worker bundle and its companion directories into
 * `.open-next/assets` so Cloudflare Pages can serve it as `_worker.js`.
 *
 * Pages Functions bundling resolves relative imports from the location of
 * `_worker.js`, so everything the worker imports must live next to it:
 *   ./cloudflare/...            (image handling, request context, skew protection)
 *   ./middleware/handler.mjs    (middleware bundle)
 *   ./server-functions/...      (Next.js server bundle)
 *   ./.build/durable-objects/... (DO exports referenced in wrangler.toml)
 */
const fs = require("node:fs");
const path = require("node:path");

const root = process.cwd();
const srcDir = path.join(root, ".open-next");
const assetsDir = path.join(srcDir, "assets");

const dirs = [
  "cloudflare",
  "middleware",
  "server-functions",
  ".build",
  "cloudflare-templates",
  "dynamodb-provider",
  "cache",
];

for (const dir of dirs) {
  const from = path.join(srcDir, dir);
  const to = path.join(assetsDir, dir);
  if (!fs.existsSync(from)) continue;
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
}

fs.copyFileSync(path.join(srcDir, "worker.js"), path.join(assetsDir, "_worker.js"));

// Pages routing rules: run the worker for everything except immutable Next.js static
// assets, which are served directly from the assets store (no 404s, no worker cost).
// In dev (`wrangler pages dev`), `_routes.json` is applied by pages-dev-pipeline.ts:
// excluded paths go straight to `env.ASSETS.fetch()`. In production, Pages applies
// the same include/exclude semantics before invoking `_worker.js`.
const routesJson = {
  version: 1,
  description: "Run the Next.js worker for all routes except immutable static assets",
  include: ["/*"],
  exclude: ["/_next/static/*"],
};
fs.writeFileSync(path.join(assetsDir, "_routes.json"), JSON.stringify(routesJson, null, 2));

// The `.build`, `cache`, `cloudflare-templates` and `dynamodb-provider` directories are
// worker build inputs, not public assets — but Pages uploads everything next to
// `_worker.js`, and wrangler errors if `_worker.js` itself is uploaded as an asset.
const assetsIgnore = [
  "_worker.js",
  "_routes.json",
  ".build",
  "cache",
  "cloudflare-templates",
  "dynamodb-provider",
  "server-functions",
  "middleware",
  "cloudflare",
  "images",
].join("\n");
fs.writeFileSync(path.join(assetsDir, ".assetsignore"), assetsIgnore + "\n");

console.log("Copied worker bundle to .open-next/assets/_worker.js");

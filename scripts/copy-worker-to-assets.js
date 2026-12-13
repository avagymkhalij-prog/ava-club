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
  exclude: ["/_next/static/*", "/images/*"],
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

// --- Sanity checks: fail the build (don't deploy a broken site) if any
// immutable static asset class is missing from the assets directory.
const requiredPaths = [
  path.join(assetsDir, "_next", "static", "chunks"),
  path.join(assetsDir, "_next", "static", "css"),
  path.join(assetsDir, "_next", "static", "media"), // self-hosted .woff2 fonts
  path.join(assetsDir, "images"), // public/ images copied by OpenNext
];
for (const p of requiredPaths) {
  if (!fs.existsSync(p)) {
    console.error(`ERROR: expected static asset path missing after build: ${p}`);
    process.exit(1);
  }
}
const hasFileWithPrefix = (dir, prefix) =>
  fs.existsSync(dir) && fs.readdirSync(dir).some((f) => f.startsWith(prefix));
if (!hasFileWithPrefix(path.join(assetsDir, "_next", "static", "chunks"), "main-app-")) {
  console.error("ERROR: main-app-*.js chunk missing from .open-next/assets/_next/static/chunks");
  process.exit(1);
}
if (!hasFileWithPrefix(path.join(assetsDir, "_next", "static", "chunks"), "webpack-")) {
  console.error("ERROR: webpack-*.js chunk missing from .open-next/assets/_next/static/chunks");
  process.exit(1);
}
const nextStaticFiles = [];
(function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else nextStaticFiles.push(full);
  }
})(path.join(assetsDir, "_next", "static"));
if (nextStaticFiles.length === 0) {
  console.error("ERROR: .open-next/assets/_next/static is empty");
  process.exit(1);
}
console.log(`Verified ${nextStaticFiles.length} files under .open-next/assets/_next/static`);

// Ensure the self-hosted font actually landed in the assets output — a missing
// woff2 means the whole site renders unstyled text on a slow connection.
const mediaDir = path.join(assetsDir, "_next", "static", "media");
const fontFiles = fs.existsSync(mediaDir)
  ? fs.readdirSync(mediaDir).filter((f) => f.endsWith(".woff2") || f.endsWith(".woff"))
  : [];
if (fontFiles.length === 0) {
  console.error("ERROR: no .woff2/.woff font files in .open-next/assets/_next/static/media — Vazirmatn would be missing in production");
  process.exit(1);
}
console.log(`Verified ${fontFiles.length} font file(s): ${fontFiles.join(", ")}`);

// Generate _headers for long-lived caching of hashed assets and public images
fs.writeFileSync(path.join(assetsDir, "_headers"), require("./assets-headers.js"));
console.log("Wrote .open-next/assets/_headers (cache rules)");

// Never ship env snapshots containing secrets as public assets. OpenNext
// snapshots `.env` values into `cloudflare/next-env.mjs` (bundled INTO the
// worker where they're needed) but also copies a raw `.env` into the
// server-function directory — strip it from the deployed assets so
// `NEXTAUTH_SECRET` can't be downloaded from the site.
const leakedEnv = path.join(assetsDir, "server-functions", "default", ".env");
if (fs.existsSync(leakedEnv)) {
  fs.rmSync(leakedEnv);
  console.log("Removed server-functions/default/.env from deployed assets (secret hygiene)");
}

console.log("Copied worker bundle to .open-next/assets/_worker.js");

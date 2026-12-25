const fs = require("fs");
const s = fs.readFileSync(
  ".open-next/assets/server-functions/default/handler.mjs",
  "utf8"
);
// Find where the app-route matched request goes wrong: look for the code that
// decides "notFound" / renders error page. Specifically check whether the
// NextServer 'handleRequest' wraps route handlers. Search for 'loadManifest('
// usage reading from real fs - distDir might point to files that DON'T exist
// in the deployed worker, causing route resolution failure -> _error.
// Check which fs-based manifest loads could fail:
const hits = [...s.matchAll(/loadManifest\(_path\d?\.default\.join\(([^)]*)\)/g)].map(m => m[1]);
console.log(hits.slice(0, 20));
// check serverFunctions dir presence of required manifest files at runtime:
const base = ".open-next/assets/server-functions/default/.next/server";
for (const f of ["app-path-routes-manifest.json", "pages-manifest.json", "app-paths-manifest.json", "middleware-manifest.json", "routes-manifest.json"]) {
  console.log(f, fs.existsSync(base + "/" + f));
}

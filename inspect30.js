const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Find dev routing for Pages: miniflare pages dev uses "routerWorkerFetch" — search "routerWorker"
for (const k of ['routerWorker', 'assetWorker', 'chain', 'routerWorkerFetch', 'getRoutes(']) {
  console.log(k + ': ' + c.indexOf(k));
}
// Search text "invoked only" / "matched asset" / "not matched"
for (const k of ['Requests not matching an asset', 'not matching an asset will be forwarded']) {
  const i = c.indexOf(k);
  if (i >= 0) console.log('=== ' + k); console.log(c.substring(Math.max(0, i - 100), i + 300).replace(/\n/g, ' '));
}

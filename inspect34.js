const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Find how dev routes with _routes.json in pages dev: the "routingConfig" passed to Miniflare: search "routesJson" or "routes = " near pages dev options
for (const k of ['routesJson', 'routes: ', 'getRoutesJSON', 'routesFile', '_routes']) {
  let s = 0, n = 0;
  while (n < 6) { const i = c.indexOf(k, s); if (i < 0) break; const seg = c.substring(Math.max(0, i - 150), i + 250).replace(/\n/g, ' '); if (/pages|dev|worker|asset/i.test(seg)) { console.log('=== ' + k + ' @' + i); console.log(seg); } s = i + 1; n++; }
}

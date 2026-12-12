const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Dev: the routing worker for pages: search "parseStaticRouting(" caller at dev: find where routingSpec is passed to miniflare in dev: search "routerConfig" near "miniflare" or "devEnv"
let s = 0, n = 0;
while (n < 10) { const i = c.indexOf('has_user_worker:', s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 400), i + 300).replace(/\n/g, ' ')); s = i + 1; n++; }

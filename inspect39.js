const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Where dev runs user worker vs assets: find "getPagesDevRoutes" or check "routes" in the pages dev miniflare options: search "convertRoutes" dev, "static_routing"
const k = 'static_routing';
let s = 0, n = 0;
while (n < 10) { const i = c.indexOf(k, s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 200), i + 350).replace(/\n/g, ' ')); s = i + 1; n++; }

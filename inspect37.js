const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Find pages dev: where routingConfig generated from _routes.json or default: search "generateRoutes" caller near pages dev
const k = 'routesOutputPath';
let s = 0, n = 0;
while (n < 8) { const i = c.indexOf(k, s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 200), i + 600).replace(/\n/g, ' ')); s = i + 1; n++; }

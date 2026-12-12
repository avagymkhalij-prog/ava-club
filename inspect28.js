const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// How dev composes: search "Functions routing" or the routing evaluation in dev
const k = 'routesJSON';
let s = 0, n = 0;
while (n < 10) { const i = c.indexOf(k, s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 200), i + 300).replace(/\n/g, ' ')); s = i + 1; n++; }

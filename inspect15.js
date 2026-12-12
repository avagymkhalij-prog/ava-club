const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// find where _routes.json is used at request time in the dev server: search "include" near "exclude" routing check
const k = 'getRoutes(';
let s = 0, n = 0;
while (n < 6) { const i = c.indexOf(k, s); if (i < 0) break; console.log('=== @' + i); console.log(c.substring(Math.max(0, i - 300), i + 300).replace(/\n/g, ' ')); s = i + 1; n++; }

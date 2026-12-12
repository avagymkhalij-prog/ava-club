const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// find where the metadata 'routerConfig' key is set for pages dev miniflare: search 'routerConfig:' occurrences
let s = 0, n = 0;
while (n < 10) { const i = c.indexOf('routerConfig:', s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 250), i + 300).replace(/\n/g, ' ')); s = i + 1; n++; }

const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// search dev: "miniflare" assets router: "routerWorker" was not found; find "limitedAssetsOnly" usage
let s = 0, n = 0;
while (n < 8) { const i = c.indexOf('limitedAssetsOnly', s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 300), i + 400).replace(/\n/g, ' ')); s = i + 1; n++; }

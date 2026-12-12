const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Find where enablePagesAssetsServiceBinding is set and where the dev worker is chained with assets fetcher: search "enablePagesAssetsServiceBinding"
let s = 0, n = 0;
while (n < 8) { const i = c.indexOf('enablePagesAssetsServiceBinding', s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 300), i + 350).replace(/\n/g, ' ')); s = i + 1; n++; }

const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Dev-mode: pages dev asset server check. Find the handler that decides assets vs _worker.js in dev.
// Look for "findAssetEntryForPath" usage before worker dispatch
let s = 0, n = 0;
const hits = [];
while (n < 20) { const i = c.indexOf('findAssetEntryForPath', s); if (i < 0) break; hits.push(i); s = i + 1; n++; }
console.log('count', hits.length);
// Find the caller that combines worker + assets in dev: search for "env.ASSETS" or "assets.fetch"
const k2 = 'assets.fetch';
let s2 = 0, n2 = 0;
while (n2 < 6) { const i = c.indexOf(k2, s2); if (i < 0) break; console.log('=== assets.fetch @' + i); console.log(c.substring(Math.max(0, i - 350), i + 250).replace(/\n/g, ' ')); s2 = i + 1; n2++; }

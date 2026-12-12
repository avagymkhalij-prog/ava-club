const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Dev request flow with _worker.js: search "runAssetWorkerFirst" or "getWorkerEntry" - instead let's find where dev decides to try assets before worker. Search "assetEntry" in a dev context near "userWorker"
const k = 'userWorker';
let s = 0, n = 0;
while (n < 10) { const i = c.indexOf(k, s); if (i < 0) break; const seg = c.substring(Math.max(0, i - 250), i + 300).replace(/\n/g, ' '); if (/asset/i.test(seg)) { console.log('=== @' + i); console.log(seg); } s = i + 1; n++; }

const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Pages dev path: how the user worker + assets compose. Search "has_user_worker" usage in dev
let s = 0, n = 0;
while (n < 10) { const i = c.indexOf('has_user_worker', s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 250), i + 350).replace(/\n/g, ' ')); s = i + 1; n++; }

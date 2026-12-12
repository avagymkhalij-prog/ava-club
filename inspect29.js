const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// How dev's Miniflare routes to worker vs assets: find 'run_worker_first' usage near Miniflare config generation in dev (the second occurrence group ~2946000?). Search "invoke_user_worker_ahead_of_assets" all
let s = 0, n = 0;
while (n < 10) { const i = c.indexOf('invoke_user_worker_ahead_of_assets', s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 250), i + 350).replace(/\n/g, ' ')); s = i + 1; n++; }

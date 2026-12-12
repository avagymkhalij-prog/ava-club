const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// How does the pages-dev worker decide worker vs assets: find where generateASSETSBinding is invoked with "run_worker_first" or routerConfig — search "routerConfig"
let s = 0, n = 0;
while (n < 8) { const i = c.indexOf('routerConfig', s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 250), i + 250).replace(/\n/g, ' ')); s = i + 1; n++; }

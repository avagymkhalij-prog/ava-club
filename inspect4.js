const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// how dev routes requests: look for "_routes.json" reading in dev / "hasWorkerJs" / "getRoutesJSON"
for (const key of ['routesJSON', '_routes.json`', 'routes.json"', 'workerFirst', 'runWorkerFirst', 'workerPrefix']) {
  const i = c.indexOf(key);
  console.log(key + ': ' + i);
}
// search for the dev asset server: where it checks if request should go to worker
const k = '"_routes.json"';
let s = 0, count = 0;
while (count < 8) {
  const i = c.indexOf(k, s);
  if (i < 0) break;
  console.log('--- @' + i);
  console.log(c.substring(Math.max(0, i - 250), i + 250).replace(/\n/g, ' '));
  s = i + 1; count++;
}

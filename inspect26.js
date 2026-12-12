const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Pages dev with _worker.js: how does it combine assets + worker? find the pages dev router worker template "pages-template-worker.ts"
const k = 'pages-template';
let i = c.indexOf(k);
console.log('template @', i);
// Search where the dev _worker.js is given an "env.ASSETS" and decides order — maybe via the plugin. Search "notFoundResponse" nearby "runWorkerFirst" absent in pages dev:
// Check _routes.json behavior in dev: when no _routes.json & _worker.js exists → routing: worker gets everything? Search "generateRoutes"
for (const q of ['generateRoutes', 'buildRoutes', 'routesJSON.stringify', 'JSON.stringify({include', 'include:']) {
  let j = c.indexOf(q);
  console.log(q + ': ' + j);
  if (j >= 0) console.log(c.substring(Math.max(0, j - 200), j + 300).replace(/\n/g, ' '));
}

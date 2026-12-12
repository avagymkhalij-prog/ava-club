const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Search dev routing: "functionsHaveRoutes" or how the template plugin decides assets first
for (const k of ['functionsHaveRoutes', 'routes.json`:', 'shouldRoute', 'routingConfig', 'filepathRoutingConfig']) {
  const i = c.indexOf(k);
  if (i >= 0) { console.log('=== ' + k + ' @' + i); console.log(c.substring(Math.max(0, i - 200), i + 350).replace(/\n/g, ' ')); }
  else console.log(k + ': NOT FOUND');
}

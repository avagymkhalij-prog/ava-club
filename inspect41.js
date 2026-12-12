const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Find where dev decides: getRoutes used in pages dev: search the actual dev fetch handler chain "assetFirst" - try text "resolveRoutes" 
for (const k of ['resolveRoutes(', 'matchRoutes', 'pathToRegexp', 'invoked ahead']) {
  const i = c.indexOf(k);
  console.log(k + ': ' + i);
  if (i >= 0) console.log(c.substring(Math.max(0, i - 250), i + 350).replace(/\n/g, ' '));
}

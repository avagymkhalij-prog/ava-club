const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Find "pages dev" handler — search "advanced-mode routing" / "getResponse"
for (const k of ['getResponse', 'advancedModeRouting', 'cacheFetch', 'internalRouting', 'routeAssets']) {
  console.log(k + ': ' + c.indexOf(k));
}
// Search "then run the user worker" type comments:
for (const k of ['user worker', 'userWorker']) {
  let i = c.indexOf(k);
  if (i >= 0) { console.log('=== ' + k + ' @' + i); console.log(c.substring(Math.max(0, i - 250), i + 350).replace(/\n/g, ' ')); }
}

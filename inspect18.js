const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Dev: how wrangler serves Pages static assets. It's in "startServer"/"getPagesDevServer". Search "assets" near "onRequest" handler for _worker.js advanced mode.
// Search for the actual check: "invoked" near "matched"
for (const k of ['no matching asset', 'assetRequest', 'hasFinalRoute', 'isFinalRoute', 'matchRoute(']) {
  const i = c.indexOf(k);
  console.log(k + ': ' + i);
}
// Look for the pages dev template: "pages-template-proxy.ts"
const k2 = 'pages-template-proxy';
const i2 = c.indexOf(k2);
console.log('proxy template @', i2);
if (i2 >= 0) {
  const seg = c.substring(i2 - 100, i2 + 1500).replace(/\n/g, ' ');
  console.log(seg);
}

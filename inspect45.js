const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Where the pages dev builds the miniflare worker chain: "buildAssetOptions" caller for pages dev — search near "pages" dev.
// Instead: search "getRoutesJSONForDev" no; search "functionsDirectory" fetch flow — get the miniflare "serviceBindings" with ASSETS for pages dev:
for (const k of ['getAssetsOptions(', 'getAssetsOptions =']) {
  let i = c.indexOf(k);
  console.log(k + ' @' + i);
}
// The pages dev code that combines: search "generateAssetsFetch" usage in dev with worker: we saw getPagesAssetsFetcher. Find its caller:
let s = 0, n = 0;
while (n < 5) { const i = c.indexOf('getPagesAssetsFetcher(', s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 400), i + 400).replace(/\n/g, ' ')); s = i + 1; n++; }

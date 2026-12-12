const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// In dev, find how it checks asset match before running worker: search for 'getAsset' or 'fetchAsset' near worker invocation
for (const key of ['isAssetRequest', 'checkForAsset', 'assetExists', 'matchedAsset', 'workerOrDefault', 'shouldServeAsset']) {
  const i = c.indexOf(key);
  console.log(key + ': ' + (i >= 0 ? i : 'NOT FOUND'));
}
// Search for the phrase about running worker first only for unmatched assets in dev:
const k = 'run_worker_first';
let s = 0, n = 0;
while (n < 10) {
  const i = c.indexOf(k, s);
  if (i < 0) break;
  console.log('--- @' + i);
  console.log(c.substring(Math.max(0, i - 200), i + 200).replace(/\n/g, ' '));
  s = i + 1; n++;
}

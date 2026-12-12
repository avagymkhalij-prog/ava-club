const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Pages dev startDev handler: before @6575258, find how proxyPort / directory determined, and the assetsFetch call — find "startDev" function's asset fetch flow.
// More useful: the assetsFetch behavior — check generateHandler's 404 default: earlier we saw generateNotFoundResponse returns NotFoundResponse unless index.html exists.
// So in dev, ASSETS.fetch returns 404 for unmatched. The worker (_worker.js) runs FIRST for all requests in advanced mode? Let's find the dev flow in startDev handler around 6575000.
console.log(c.substring(6573800, 6575300).replace(/\n/g, ' '));

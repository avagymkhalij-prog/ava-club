const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// The pages dev fetch flow lives in dev files: search for where requests are tried against assets when _worker.js exists:
// "Miniflare" pages dev plugin passes "routes" via "serveRegexp". Search "serveRegexp" / "invokeUserWorker"
for (const k of ['serveRegexp', 'invokeUserWorker', 'userWorkerFirst', 'routerWorkerOptions', 'hasUserWorker']) {
  console.log(k + ': ' + c.indexOf(k));
}
// Also the template plugin we saw is for functions; for _worker.js dev the request goes: miniflare assets router first, then user worker.
// Search "ready on" message formatting:
const i = c.indexOf('not matching an asset will be forwarded');
console.log(c.substring(i - 1500, i + 200).replace(/\n/g, ' '));

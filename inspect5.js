const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// In dev: how requests route to _worker.js — find "runWorkerFirst" is absent; find default routing for advanced mode
// Search for text near "Advanced Mode" or how _worker.js handles all requests
for (const key of ['Advanced Mode', 'advanced mode', 'serveStaticAssetsFirst', 'invoked for all']) {
  let i = c.indexOf(key);
  while (i >= 0) {
    console.log('=== ' + key + ' @' + i);
    console.log(c.substring(Math.max(0, i - 250), i + 350).replace(/\n/g, ' '));
    i = c.indexOf(key, i + 1);
  }
}

const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// generateAssetsFetch — the dev asset fetcher. Check how it decides 404 vs serve.
const i = c.indexOf('generateAssetsFetch(');
console.log(c.substring(i, i + 2500).replace(/\n/g, ' '));

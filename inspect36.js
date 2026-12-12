const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// find where the user worker + assets fetcher combined in dev: look for the "miniflareRoutes"/"routesJSON" in dev options near getMiniflareOptions
console.log(c.substring(8303100, 8306000).replace(/\n/g, ' '));

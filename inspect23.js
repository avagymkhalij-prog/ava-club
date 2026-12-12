const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Find where generateHandler options include routerConfig — see if dev uses not_found_handling / whether assetsFetch 404s by default
const i = c.indexOf('generateHandler(');
console.log(c.substring(Math.max(0, i - 300), i + 1200).replace(/\n/g, ' '));

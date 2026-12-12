const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Get the full supported pages fields list to see what Pages config allows
console.log(c.substring(568012, 568600).replace(/\n/g, ' '));

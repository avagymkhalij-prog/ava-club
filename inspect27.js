const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
console.log(c.substring(6359500, 6362400).replace(/\n/g, ' '));

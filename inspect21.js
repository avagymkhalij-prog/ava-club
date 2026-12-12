const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
console.log('ASSET CONFIG @651335:');
console.log(c.substring(651100, 651900).replace(/\n/g, ' '));
console.log();
console.log('ASSETS FETCH @8246746:');
console.log(c.substring(8246400, 8247300).replace(/\n/g, ' '));

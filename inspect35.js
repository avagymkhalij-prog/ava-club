const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Dev routing decision: search "invokedUserWorker" or the miniflare setup in pages dev: "setupMiniflareOptions" / "getMiniflareOptions"
for (const k of ['getMiniflareOptions', 'miniflareOptions', 'optionsFromMiniflare', 'buildMiniflare']) {
  const i = c.indexOf(k);
  console.log(k + ': ' + i);
}
// Find where the pages dev defines the ASSETS + user worker chain: search "generateASSETSBinding(" caller
let s = 0, n = 0;
while (n < 6) { const i = c.indexOf('generateASSETSBinding(', s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 300), i + 300).replace(/\n/g, ' ')); s = i + 1; n++; }

const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// The dev proxy: search "proxy" near "internalFetch" or the pages dev server handler
for (const k of ['handleAdvancedModeRequest', 'advancedMode', 'runRequest', 'pagesTemplatePlugin']) {
  console.log(k + ': ' + c.indexOf(k));
}
// The key: in Pages dev, static assets are served by `Miniflare` assets when no worker matches.
// Find "fallback" near "ASSETS"
let s = 0, n = 0;
const hits = [];
while (n < 10) { const i = c.indexOf('ASSETS', s); if (i < 0) break; hits.push(i); s = i + 1; n++; }
console.log('ASSETS hits:', hits.length);
for (const j of hits) { const seg = c.substring(Math.max(0, j - 150), j + 150).replace(/\n/g, ' '); if (/fetch|fallback|worker/i.test(seg)) { console.log('--- @' + j); console.log(seg); } }

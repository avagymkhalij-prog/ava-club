const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Find dev-mode request handling for advanced-mode _worker.js: search "_workerJS" usages
let s = 0, n = 0; const hits = [];
while (n < 20) { const i = c.indexOf('_workerJS', s); if (i < 0) break; hits.push(i); s = i + 1; n++; }
console.log('count', hits.length);
// print ones that mention fetch/handler
for (const j of hits) {
  const seg = c.substring(Math.max(0, j - 150), j + 250).replace(/\n/g, ' ');
  if (/fetch|handler|routing|route/i.test(seg)) { console.log('--- @' + j); console.log(seg); }
}

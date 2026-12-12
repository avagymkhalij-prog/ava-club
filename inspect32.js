const fs = require('fs');
const c = fs.readFileSync('node_modules/wrangler/wrangler-dist/cli.js', 'utf8');
// Where does the pages dev routing happen — the "pages dev" miniflare options builder. Search "getPagesDevOptions" or "miniflareRoutes" / "buildMiniflare"
for (const k of ['pagesBuildOutputDir', 'pages_build_output_dir']) {
  let s = 0, n = 0;
  while (n < 20) { const i = c.indexOf(k, s); if (i < 0) break; console.log('--- @' + i); console.log(c.substring(Math.max(0, i - 200), i + 250).replace(/\n/g, ' ')); s = i + 1; n++; }
}

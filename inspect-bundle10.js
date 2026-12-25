const fs = require("fs");
const s = fs.readFileSync(
  ".open-next/assets/server-functions/default/handler.mjs",
  "utf8"
);
// Missing: chunk 154 (libsql adapter lazy chunk). It was excluded from the
// runtime switch's require list? No, it was there as require__. Check:
console.log("require__=chunk154 def:", s.includes('require__=__commonJS({".open-next/server-functions/default/.next/server/chunks/154.js"'));
// get its factory:
const i = s.indexOf('require__=__commonJS({".open-next/server-functions/default/.next/server/chunks/154.js"');
console.log(JSON.stringify(s.slice(i - 60, i + 200)));
// check dynamic require in register route module for chunk 154 & 466 via r.e(154)
const rIdx = s.indexOf("require_route2");
const mod = s.slice(rIdx, rIdx + 50000);
console.log("route module dynamic chunks:", [...new Set([...mod.matchAll(/r\.e\((\d+)\)/g)].map(m => m[1]))]);

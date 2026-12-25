const fs = require("fs");
const s = fs.readFileSync(
  ".open-next/assets/server-functions/default/handler.mjs",
  "utf8"
);
const rIdx = s.indexOf("require_route2");
const mod = s.slice(rIdx, s.indexOf("var require_page=", rIdx));
console.log("route module len:", mod.length);
console.log("chunk ids ref:", [...new Set([...mod.matchAll(/\.e\((\d+)\)/g)].map(m => m[1]))]);
console.log("has prisma d1:", mod.includes("PrismaD1") || mod.includes("bN"));
// Show how chunk modules 948/394/753/972 get loaded: find 't.X(0,[948'
const x = mod.indexOf("[948");
console.log(JSON.stringify(mod.slice(x - 60, x + 60)));

const fs = require("fs");
const s = fs.readFileSync(
  ".open-next/assets/server-functions/default/handler.mjs",
  "utf8"
);
const names = [...s.matchAll(/require__(\d+)=__commonJS\(\{"\.open-next\/server-functions\/default\/\.next\/server\/chunks\/(\d+)\.js"/g)].map(m => m[1] + ":" + m[2]);
console.log("chunk factory map:", names.join(" "));
const altnames = [...s.matchAll(/require__(\d+)=__commonJS\(\{"\.open-next\/server-functions\/default\/\.next\/server\/chunks\/(\d+)\.js"/g)];
console.log(altnames.length);

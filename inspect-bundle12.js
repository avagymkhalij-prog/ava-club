const fs = require("fs");
const s = fs.readFileSync(
  ".open-next/assets/server-functions/default/handler.mjs",
  "utf8"
);
// verify each chunk factory body for 948, 394, 753, 972 — do they end normally?
for (const [fact, id] of [["require__15", "948"], ["require__3", "394"], ["require__13", "753"], ["require__16", "972"]]) {
  const i = s.indexOf("var " + fact + "=__commonJS");
  const next = s.indexOf("=__commonJS", i + 30);
  const body = s.slice(i, next < 0 ? i + 400 : next);
  console.log(id, "len:", body.length, "tail:", JSON.stringify(body.slice(-80)));
}

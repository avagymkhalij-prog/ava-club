(async () => {
  // server action POST (Next-Action header) simulating registerUser
  const r = await fetch("https://avagymkhalij.ir/register", {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=UTF-8",
      "Next-Action": "test",
    },
    body: "[]",
  });
  console.log("action POST /register", r.status, (await r.text()).slice(0, 200).replace(/\n/g, " "));
  // does /register SSR fine now?
  const g = await fetch("https://avagymkhalij.ir/register");
  console.log("GET /register", g.status);
})();

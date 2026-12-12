(async () => {
  const r = await fetch("https://avagymkhalij.ir/register");
  const t = await r.text();
  // find the login/register client chunk referenced:
  const reg = t.match(/app\/\(auth\)\/register\/page-[a-f0-9]+\.js/);
  const log = t.match(/app\/\(auth\)\/login\/page-[a-f0-9]+\.js/);
  console.log("deployed register chunk:", reg && reg[0]);
  console.log("deployed login chunk:", log && log[0]);
  // fetch the register chunk and search for the action id 50752e5c (createSession)
  if (reg) {
    const c = await (await fetch("https://avagymkhalij.ir/_next/static/chunks/" + reg[0])).text();
    console.log("register chunk size:", c.length);
    console.log("has 50752e5c (createSession):", c.includes("50752e5c626e8af8772fd68e903f847bc14a917f"));
    console.log("has d83855df (registerUser):", c.includes("d83855dfd6794cda80db90863dd1a8de4ac5c42b"));
  }
})();

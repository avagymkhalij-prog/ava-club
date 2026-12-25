// Execute the actual standalone handler bundle the way workerd would, but
// under Node with a minimal workerd shim (navigator.userAgent etc.).
process.env.CF_PAGES = "1";
process.env.NEXT_RUNTIME = "nodejs";
// minimal cloudflare context: DB binding absent on purpose? Provide fake DB so
// prisma init path goes D1... simpler: leave absent; expect JSON DB_CONNECT.
(async () => {
  const mod = await import(
    "./.open-next/server-functions/default/handler.mjs?run=1"
  ).catch(async () => {
    // esm import of file with query may fail on Windows; use pathToFileURL
    const { pathToFileURL } = await import("node:url");
    return import(
      pathToFileURL(".open-next/server-functions/default/handler.mjs").href
    );
  });
  console.log("keys:", Object.keys(mod));
  const req = new Request("http://localhost:3000/api/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: '{"name":"Test User","nationalId":"1234567893"}',
  });
  const res = await mod.handler(
    req,
    {},
    { waitUntil() { }, passThroughOnException() { } },
    new AbortController().signal
  );
  console.log("STATUS:", res.status, "CT:", res.headers.get("content-type"));
  console.log("BODY:", (await res.text()).slice(0, 300));
  process.exit(0);
})().catch((e) => {
  console.error("BOOT FAIL:", e.message);
  console.error(e.stack.split("\n").slice(0, 10).join("\n"));
  process.exit(1);
});

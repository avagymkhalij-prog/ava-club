// Found it: "prisma.class.findMany is not a function" — the double Proxy in
// lib/prisma.ts breaks delegation: the outer proxy binds `client[prop]` where
// client = getPrisma() result — the PLACEHOLDER proxy, whose get returns a
// NEW async function for every prop (never delegating $transaction etc. or
// nested model objects like prisma.class). `prisma.class` returns an async
// FUNCTION, not a model delegate → "findMany is not a function".
// This explains ALL prod failures:
//  - /api/classes: 503 (caught) — same root
//  - /api/auth/*: login route throws inside try but PrismaClient error
//    "class.findMany is not a function"→ caught → JSON... but we saw HTML 500!
//  Actually with proxy, prisma.user.findUnique calls placeholder async fn,
//  which awaits pending, gets real client, calls client['user'].findUnique —
//  client.user is a model delegate object, findUnique exists... hmm but
//  getPrisma's placeholder get returns `async(...args)` for EVERY prop
//  including 'user', so prisma.user === async fn, then .findUnique on an
//  async function → undefined → TypeError thrown OUTSIDE route try? No,
//  inside try. But it 500'd HTML... because the TypeError "findUnique is
//  not a function" happens on the return of the awaited proxy call — still
//  inside try/catch. Yet prod shows HTML 500.
//  In any case: fix = remove the fragile double-proxy and use a proper
//  singleton with async factory + $extends-free lazy sync access.
console.log("analysis done");

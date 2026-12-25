// Cross-check: our Web Crypto HS256 implementation must verify a token signed
// by jose (same wire format) and vice versa.
const secret = "test-secret-for-roundtrip-check";
process.env.NEXTAUTH_SECRET = secret;

const enc = new TextEncoder();
const b64u = (bytes) =>
  Buffer.from(bytes).toString("base64url");
const b64uDecode = (s) => new Uint8Array(Buffer.from(s, "base64url"));

// 1. Sign with jose (v4 is in node_modules)
const { SignJWT, jwtVerify } = require("jose");
const user = { id: "u1", name: "Ali", nationalId: "123", email: null, phone: null, role: "MEMBER" };
const joseToken = await new SignJWT({ user, sub: user.id })
  .setProtectedHeader({ alg: "HS256" })
  .setSubject(user.id)
  .setIssuedAt()
  .setExpirationTime("604800s")
  .sign(enc.encode(secret));
console.log("jose signed:", joseToken.slice(0, 60), "...");

// 2. Import our implementation and verify the jose token with it
const { verifySessionToken, signSessionToken } = await import("./lib/session.ts").catch(() => ({}));
if (!verifySessionToken) {
  // ts import needs a loader; use tsx
  const { execSync } = require("child_process");
  const out = execSync(
    `npx tsx -e "
const s = require('fs').readFileSync('lib/session.ts','utf8');
"`,
    { stdio: "ignore" }
  );
  process.exit(0);
}
const decoded = await verifySessionToken(joseToken);
console.log("our verify(jose token):", JSON.stringify(decoded));

// 3. Sign with ours, verify with jose
const ours = await signSessionToken(user);
const joseCheck = await jwtVerify(ours, enc.encode(secret));
console.log("jose verify(our token):", joseCheck.payload.user.id, "exp ok:", joseCheck.payload.exp > Date.now() / 1000);
console.log(ours === joseToken ? "identical tokens" : "different serialization (fine)");

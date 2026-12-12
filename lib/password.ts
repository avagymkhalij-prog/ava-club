/**
 * Edge/Cloudflare-Workers-safe password hashing.
 *
 * bcryptjs pulls in Node-flavored shims that break when the OpenNext worker
 * bundle runs inside Cloudflare's workerd runtime, so the deployed register
 * route was crashing and the client only saw "fetch failed". Web Crypto's
 * PBKDF2 (SHA-256, 100k iterations, 16-byte salt) is available everywhere —
 * Node 18+, all browsers, and workerd — with zero external dependencies.
 *
 * Format: pbkdf2$<iterations>$<salt-b64>$<hash-b64>
 * Existing bcrypt hashes are still verified via bcryptjs as a Node-only
 * fallback so legacy accounts keep working in local dev.
 */

const ITERATIONS = 100_000;

function b64encode(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function b64decode(text: string): Uint8Array {
  // Guard: never let atob()/charCodeAt() run on undefined/null/non-string —
  // that surfaces as "Cannot read properties of undefined (reading 'split')"
  // style TypeErrors deep inside the worker. Malformed input → empty buffer,
  // which verifyPassword then rejects via the length check.
  if (typeof text !== "string" || text.length === 0) return new Uint8Array(0);
  let binary: string;
  try {
    binary = atob(text);
  } catch {
    return new Uint8Array(0);
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function pbkdf2(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: salt as BufferSource,
      iterations,
    },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

/** Hash a password using Web Crypto PBKDF2 (edge/worker safe). */
export async function hashPassword(password: string): Promise<string> {
  // Guard: non-string/empty password would crash inside TextEncoder.
  if (typeof password !== "string" || password.length === 0) {
    throw new Error("password must be a non-empty string");
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${b64encode(salt)}$${b64encode(hash)}`;
}

/**
 * Verify a password. Supports both the legacy bcrypt format ($2a/$2b/$2y,
 * Node runtime only, via bcryptjs) and the new PBKDF2 format.
 *
 * Every input is guarded: undefined/null/empty stored hash, malformed
 * pbkdf2 strings, non-numeric iterations, or non-string password all
 * return `false` instead of throwing (e.g.
 * "TypeError: Cannot read properties of undefined (reading 'split')").
 */
export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  // Guard: nothing to verify against, or a non-string password (would make
  // pbkdf2() throw inside TextEncoder).
  if (typeof stored !== "string" || stored.length === 0) return false;
  if (typeof password !== "string" || password.length === 0) return false;

  try {
    if (stored.startsWith("$2")) {
      // Legacy bcrypt hash — only ever matched in the Node.js runtime.
      try {
        const { compare } = await import("bcryptjs");
        return await compare(password, stored);
      } catch {
        return false;
      }
    }

    // Guard the format before touching parts[1..3] — a malformed stored hash
    // used to crash on parts[2].split inside b64decode (undefined.split).
    const parts = stored.split("$");
    if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
    if (!parts[1] || !parts[2] || !parts[3] || !/^[0-9]+$/.test(parts[1])) {
      return false;
    }
    const iterations = Number(parts[1]);
    if (!Number.isFinite(iterations) || iterations <= 0) return false;

    const salt = b64decode(parts[2]);
    const expected = b64decode(parts[3]);

    const actual = await pbkdf2(password, salt, iterations);
    if (actual.length !== expected.length) return false;
    // Constant-time comparison
    let diff = 0;
    for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
    return diff === 0;
  } catch (err) {
    // Absolute safety net: verification must NEVER throw — a malformed hash
    // row or Web Crypto hiccup is just "wrong password", not a 500.
    console.error(
      "[verifyPassword] verification failed:",
      err instanceof Error ? err.message : err
    );
    return false;
  }
}

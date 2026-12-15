import { defineCloudflareConfig } from "@opennextjs/cloudflare";

/**
 * OpenNext Cloudflare adapter config.
 *
 * In @opennextjs/cloudflare 1.x the Cloudflare request context
 * (`getCloudflareContext()` → `env.DB` D1 binding, `NEXTAUTH_SECRET`, …) is
 * ALWAYS available inside route handlers / RSC / Server Actions — no extra
 * option needed. `defineCloudflareConfig` only takes cache-related overrides,
 * which we leave at their fast defaults.
 */
export default defineCloudflareConfig({});

/**
 * Generates `.open-next/assets/_headers` so Cloudflare Pages serves correct
 * cache headers and content types for the Next.js static assets and the
 * files copied from `public/`.
 *
 * - /_next/static/* — content-hashed, immutable → 1 year cache
 * - /images/* (from public/) → 1 day cache, revalidate
 * - Fonts (woff2) → 1 year, immutable, correct mime type
 */
const routes = [
  // Immutable, content-hashed Next.js build output
  "/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable",
  // Locally-hosted Vazirmatn font (hashed filename → immutable)
  "/_next/static/media/*\n  Cache-Control: public, max-age=31536000, immutable\n  Content-Type: font/woff2",
  // public/ images (trainer SVG placeholders, favicon, etc.)
  "/images/*\n  Cache-Control: public, max-age=86400, stale-while-revalidate=604800",
  "/favicon.ico\n  Cache-Control: public, max-age=86400",
];

module.exports = routes.join("\n\n") + "\n";

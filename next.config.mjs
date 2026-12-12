/** @type {import('next').NextConfig} */
const nextConfig = {
  // NEXTAUTH_SECRET is a server-only secret. Without this, Next's env-loader
  // emits it to `.open-next/cloudflare/next-env.mjs` (visible to anyone who
  // fetches the worker bundle) AND inlines it into client bundles.
  env: {},
  output: "standalone",
  // Cloudflare Workers cannot run the default Next.js image optimization
  // server (it needs Node.js sharp). Simplest reliable option:
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

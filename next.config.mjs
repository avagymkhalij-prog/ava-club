/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  // Cloudflare Workers cannot run the default Next.js image optimization
  // server (it needs Node.js sharp). Simplest reliable option:
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

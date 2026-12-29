import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() { return [{source:'/api/:path*',destination:(process.env.API_ORIGIN || 'http://127.0.0.1:14070')+'/api/:path*'}]; },
  outputFileTracingRoot: __dirname,
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;



import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dashboard pages are per-user and read the session cookie on every request,
  // so plain dynamic rendering is simpler here than Cache Components.
  cacheComponents: false,
  experimental: {
    serverActions: {
      // school logos and manual section logos up to 5 MB
      bodySizeLimit: "6mb",
    },
  },
  // node-appwrite and resvg must stay server-side Node modules
  serverExternalPackages: ["node-appwrite", "@resvg/resvg-js"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

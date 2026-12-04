import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Payout receipts (≤5 MB) are uploaded through a Server Action.
    serverActions: { bodySizeLimit: "6mb" },
  },
  images: {
    remotePatterns: [
      // EasyOrders product images
      { protocol: "https", hostname: "easyorders.fra1.digitaloceanspaces.com" },
      { protocol: "https", hostname: "*.easy-orders.net" },
      // Mock data (removed in Phase 2)
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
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

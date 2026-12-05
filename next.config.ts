import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Placeholder product photography (Unsplash) until KRC supplies its own photos.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      // Neon Object Storage, public "products" bucket (any branch endpoint).
      { protocol: "https", hostname: "**.aws.neon.tech", pathname: "/products/**" },
    ],
  },
};

export default nextConfig;

import type { NextConfig } from "next";

// Every page is per-user and dynamic, so Cache Components / Partial Prefetching are off.
const nextConfig: NextConfig = {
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

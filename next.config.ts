import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ponytail: static HTML/JS export into out/ for Cloudflare Pages (tohe-ulis.pages.dev)
  output: "export",
  trailingSlash: true,
  // drei <Html> unmounts its private React root during the dev StrictMode
  // double-invoke, which React 19.3 flags as "synchronously unmount a root
  // while React was already rendering" (6x per Canvas). Dev-only check; off.
  reactStrictMode: false,
  experimental: {
    // The disk snapshot of the turbopack persistent cache OOMs on
    // memory-constrained dev machines (SST zstd write); a full export build
    // only takes ~2s so caching buys nothing. Re-enable if builds get slow.
    turbopackFileSystemCacheForBuild: false,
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

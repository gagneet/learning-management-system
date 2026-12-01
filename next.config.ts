import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Disable image optimization in production (serve images directly)
    unoptimized: true,
  },
  experimental: {
    // proxy.ts buffers request bodies; paper-work photos are up to 10 MB plus multipart overhead (TC-8).
    proxyClientMaxBodySize: "11mb",
  },
};

export default nextConfig;

import type { NextConfig } from "next";
import { version } from "./package.json";

const nextConfig: NextConfig = {
  // The version shown in the footers and /api/health (lib/version.ts).
  env: { NEXT_PUBLIC_APP_VERSION: version },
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

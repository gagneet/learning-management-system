import type { NextConfig } from "next";
import { version } from "./package.json";

const nextConfig: NextConfig = {
  // The version shown in the footers and /api/health (lib/version.ts).
  env: { NEXT_PUBLIC_APP_VERSION: version },
  images: {
    // Disable image optimization in production (serve images directly)
    unoptimized: true,
  },
  // AUD-performance-2: public files are otherwise served `max-age=0`, so the logo revalidated on every page.
  // A week, not `immutable`: these names carry no hash, so a changed file shows up within the week.
  // Rename the file if a change must show at once. (CloudFlare caches these extensions and follows this header.)
  async headers() {
    const week = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }];
    return [
      { source: "/aetherlearn-:file(.+\\.(?:png|ico))", headers: week },
      { source: "/marketing/:file(.+\\.(?:jpg|png|webp))", headers: week },
      { source: "/favicon.ico", headers: week },
    ];
  },
  experimental: {
    // proxy.ts buffers request bodies; paper-work photos are up to 10 MB plus multipart overhead (TC-8).
    proxyClientMaxBodySize: "11mb",
  },
};

export default nextConfig;

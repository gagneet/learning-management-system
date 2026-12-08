// @featuretrace:app-version — The version people see (footers, /api/health) is package.json's, set at build time.
// Layer: test
// Data flow: package.json → next.config.ts env NEXT_PUBLIC_APP_VERSION → lib/version.ts → Footer, /api/health (global)
// Related: next.config.ts, lib/version.ts, components/Footer.tsx, app/api/health/route.ts
import pkg from "@/package.json";
import nextConfig from "@/next.config";
import { renderToStaticMarkup } from "react-dom/server";

describe("app version", () => {
  it("the build exposes package.json's version", () => {
    expect(nextConfig.env?.NEXT_PUBLIC_APP_VERSION).toBe(pkg.version);
  });

  it("the footers show it", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", pkg.version);
    vi.resetModules();
    const { Footer } = await import("@/components/Footer");
    expect(renderToStaticMarkup(Footer({ variant: "app" }))).toContain(`v${pkg.version}`);
    expect(renderToStaticMarkup(Footer({}))).toContain(`Version ${pkg.version}`);
    vi.unstubAllEnvs();
  });

  it("falls back to 'dev' outside a build", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "");
    vi.resetModules();
    const { APP_VERSION } = await import("@/lib/version");
    expect(APP_VERSION).toBe("dev");
    vi.unstubAllEnvs();
  });
});

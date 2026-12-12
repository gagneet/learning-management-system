// AUD-performance-2 (P-M2, P-M3, P-L6): fonts, logo, favicon and cache headers sent on every page.
// Layer: test
// Related: app/fonts.ts, app/layout.tsx, next.config.ts, public/
import { existsSync, readFileSync, statSync } from "node:fs";
import nextConfig from "@/next.config";
// Next's own matcher for headers() sources (internal path: if a Next upgrade moves it, tsc and this test fail loudly).
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";

const read = (p: string) => readFileSync(p, "utf8");
const size = (p: string) => statSync(p).size;
/** Width and height from a PNG's IHDR chunk. */
const pngSize = (p: string) => {
  const b = readFileSync(p);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
};
/** Width from a baseline JPEG's SOF0 marker. */
const jpegWidth = (p: string) => {
  const b = readFileSync(p);
  for (let i = 2; i < b.length; ) {
    const marker = b[i + 1];
    if (b[i] !== 0xff || marker === 0xda) break; // SOF comes before the scan; length-less markers only appear after it
    if (marker === 0xc0 || marker === 0xc2) return b.readUInt16BE(i + 7);
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error(`no SOF in ${p}`);
};

describe("fonts (P-M2)", () => {
  it("Inter is gone: not loaded, not in Tailwind, not in the CSS", () => {
    expect(read("app/fonts.ts")).not.toMatch(/Inter\b/);
    expect(read("app/layout.tsx")).not.toMatch(/\binter\b/);
    expect(read("tailwind.config.ts")).not.toMatch(/font-inter/);
    expect(read("app/globals.css")).not.toMatch(/font-inter/);
  });

  it("Atkinson is not preloaded (it loads on the student pages that use it); the others still are", () => {
    const src = read("app/fonts.ts");
    const atkinson = src.slice(src.indexOf("Atkinson_Hyperlegible({"));
    expect(atkinson.slice(0, atkinson.indexOf("});"))).toMatch(/preload:\s*false/);
    expect(src.match(/preload:\s*false/g)).toHaveLength(1);
  });
});

describe("logo, favicon and screenshots (P-M3, P-L6)", () => {
  it("the header logo is 2x its largest display height (42 px) and under 20 KB", () => {
    expect(pngSize("public/aetherlearn-header-logo.png").height).toBe(84);
    expect(size("public/aetherlearn-header-logo.png")).toBeLessThan(20_000);
  });

  it("the small mark is 2x its largest display size (64 px) and under 15 KB", () => {
    expect(pngSize("public/aetherlearn-favicon.png").width).toBeLessThanOrEqual(128);
    expect(size("public/aetherlearn-favicon.png")).toBeLessThan(15_000);
  });

  it("the favicon is a small .ico, and the layout points at it", () => {
    expect(size("public/favicon.ico")).toBeLessThan(5_000);
    const ico = readFileSync("public/favicon.ico"); // ICO header (reserved 0, type 1), not a renamed PNG
    expect([ico.readUInt16LE(0), ico.readUInt16LE(2)]).toEqual([0, 1]);
    expect(read("app/layout.tsx")).toContain("icon: '/favicon.ico'");
  });

  it("home page screenshots are at most 1120 px wide (2x the 560 px column)", () => {
    for (const f of ["public/marketing/parent-session.jpg", "public/marketing/student-help.jpg"]) {
      expect(jpegWidth(f)).toBeLessThanOrEqual(1120);
      expect(size(f)).toBeLessThan(120_000);
    }
  });

  it("unused icons and multi-hundred-KB logo copies are deleted", () => {
    for (const f of [
      "app/icon.png", "app/icon.svg", "public/aetherlearn-favicon.ico", "public/aetherlearn-favicon.svg",
      "public/aether-learn.svg", "public/aetherlearn-header-logo.svg", "public/aetherlearn-footer-logo.png",
      "public/aetherlearn-footer-logo.svg", "public/favicon.svg", "public/images",
    ]) expect(existsSync(f), f).toBe(false);
  });
});

describe("cache headers for public images (P-M3)", () => {
  it("logo, favicon and marketing images are cached for a week, not revalidated every visit", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    for (const source of ["/aetherlearn-:file(.+\\.(?:png|ico))", "/marketing/:file(.+\\.(?:jpg|png|webp))", "/favicon.ico"]) {
      const rule = rules.find((r) => r.source === source);
      const cc = rule?.headers.find((h) => h.key === "Cache-Control")?.value ?? "";
      expect(cc, source).toMatch(/max-age=604800/);
      expect(cc, source).not.toMatch(/immutable/); // file names carry no hash, so a changed file must show up within the week
    }
  });

  it("each rule matches the real files and nothing outside them (Next's own matcher)", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const cached = (path: string) => rules.some((r) => getPathMatch(r.source)(path) !== false);
    for (const p of ["/aetherlearn-header-logo.png", "/aetherlearn-favicon.png", "/favicon.ico", "/marketing/parent-session.jpg"]) {
      expect(cached(p), p).toBe(true);
    }
    for (const p of ["/", "/dashboard", "/api/health", "/aetherlearn", "/marketing", "/features/aetherlearn-x", "/aetherlearn-login", "/marketing/page"]) {
      expect(cached(p), p).toBe(false);
    }
  });

  it("no long cache on pages or API routes", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    expect(rules.every((r) => r.source !== "/:path*" && !r.source.startsWith("/api"))).toBe(true);
  });
});

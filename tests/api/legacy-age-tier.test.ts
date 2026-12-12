// @featuretrace:app-shell — AUD-simplify-4: the 1.x age-tier system is gone; only the student shell sets data-tier.
// Layer: test
// Data flow: tests → source of contexts/ThemeContext.tsx, app/globals.css (global)
import { existsSync, readFileSync } from "node:fs";

const theme = readFileSync("contexts/ThemeContext.tsx", "utf8");
const css = readFileSync("app/globals.css", "utf8");

describe("legacy age tier (AUD-simplify-4, simplify M2)", () => {
  it("negative: ThemeProvider no longer puts data-tier on <html> or saves an ageTier", () => {
    expect(theme).not.toMatch(/setAttribute\(\s*['"]data-tier/);
    expect(theme).not.toMatch(/setItem\(\s*['"]ageTier/);
    expect(theme).not.toMatch(/setTier|fontSize/);
    expect(existsSync("lib/design/age-tiers.ts")).toBe(false);
  });
  it("positive: a stale 1.x ageTier left in the browser is cleared", () => {
    expect(theme).toMatch(/removeItem\(\s*['"]ageTier['"]\s*\)/);
  });
  it("edge: the tier text sizes still apply to the student shell frame, and only there", () => {
    expect(css).toMatch(/\[data-shell\]\[data-tier="tier1"\]\s*\{/);
    expect(css).toMatch(/\[data-shell\]\[data-tier="tier2"\]\s*\{/);
    expect(css.match(/(^|[\s,}])\[data-tier=/gm)).toBeNull();
  });
});

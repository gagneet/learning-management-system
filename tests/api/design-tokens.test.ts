// @featuretrace:design-tokens — The AetherLearn redesign tokens (handoff README §Design tokens) are the single source for Tailwind and charts.
// Layer: test
// Related: lib/design/tokens.ts
//          tailwind.config.ts
//          app/fonts.ts
//          app/globals.css
import { readFileSync } from "node:fs";
import config from "@/tailwind.config";
import { tokens, ROLE_TINTS, NEED_STATES, TIER_SURFACES } from "@/lib/design/tokens";

type ColorMap = Record<string, string | Record<string, string>>;
const extend = config.theme?.extend as { colors: ColorMap; fontFamily: Record<string, string[]>; borderRadius: Record<string, string> };

describe("design tokens", () => {
  it("defines the neutral surfaces and ink from the handoff", () => {
    expect(tokens.paper).toBe("#FBFAF7");
    expect(tokens.surface).toBe("#FFFFFF");
    expect(tokens.subtle).toBe("#F3F1EC");
    expect(tokens.line).toBe("#E8E4DC");
    expect(tokens.lineSoft).toBe("#F0ECE4");
    expect(tokens.ink).toBe("#1C2430");
    expect(tokens.ink2).toBe("#4A5260");
    expect(tokens.ink3).toBe("#6B7280");
    expect(tokens.owl).toBe("#F08A24");
  });

  it("has a tint for every role, including the new ASSESSOR", () => {
    for (const r of ["STUDENT", "TEACHER", "ASSESSOR", "PARENT", "CENTER_SUPERVISOR", "FINANCE_ADMIN", "CENTER_ADMIN", "SUPER_ADMIN"]) {
      expect(ROLE_TINTS[r], r).toMatchObject({ bar: expect.stringMatching(/^#[0-9A-F]{6}$/), pill: expect.any(String), ink: expect.any(String) });
    }
    expect(ROLE_TINTS.TEACHER).toEqual({ bar: "#2F62B8", pill: "#EAF0FA", ink: "#1E4A94" });
    expect(ROLE_TINTS.ASSESSOR).toEqual({ bar: "#A23B7A", pill: "#F8EAF2", ink: "#8E3168" });
  });

  it("names every need state with a label (colour is never alone)", () => {
    expect(Object.keys(NEED_STATES)).toEqual(["help", "idle", "stuck", "waiting", "on_track", "away", "done"]);
    expect(NEED_STATES.help).toMatchObject({ label: "Needs help", solid: "#C2362B", tint: "#FDECEA" });
    expect(NEED_STATES.done.label).toBe("Done");
  });

  it("gives each age tier its page background", () => {
    expect(TIER_SURFACES.tier1.page).toBe("#FFF6E5");
    expect(TIER_SURFACES.tier2.page).toBe("#F6F8F7");
    expect(TIER_SURFACES.tier3.sidebar).toBe("#1A1F27");
  });

  it("exposes the tokens as Tailwind utilities", () => {
    expect(extend.colors.paper).toBe("#FBFAF7");
    expect(extend.colors.ink).toMatchObject({ DEFAULT: "#1C2430", 2: "#4A5260", 3: "#6B7280" });
    expect(extend.colors.line).toMatchObject({ DEFAULT: "#E8E4DC", soft: "#F0ECE4" });
    expect(extend.colors.role).toMatchObject({ student: "#0E7C86", tutor: "#2F62B8", assessor: "#A23B7A", parent: "#5B4FC4" });
    expect(extend.colors.need).toMatchObject({ help: "#C2362B", ok: "#2E7D4F", done: "#8A9099" });
    expect(extend.fontFamily.mono[0]).toBe("var(--font-jetbrains)");
    expect(extend.fontFamily.read[0]).toBe("var(--font-atkinson)");
    expect(extend.borderRadius).toMatchObject({ card: "16px", "card-student": "20px", "card-young": "32px" });
  });

  it("keeps the WCAG aa() shade shift and the existing primary teal", () => {
    expect((extend.colors.green as Record<string, string>)[600]).toBe("#15803d");
    // amber-600 (#d97706) is 3.18:1 with white text; shifted to stock amber-700 (#b45309, 5.0:1).
    expect((extend.colors.amber as Record<string, string>)[600]).toBe("#b45309");
    expect((extend.colors.primary as Record<string, string>).DEFAULT).toBe("#0D7377");
  });

  it("loads JetBrains Mono as --font-jetbrains on <html>", () => {
    expect(readFileSync("app/fonts.ts", "utf8")).toMatch(/JetBrains_Mono[\s\S]*variable: '--font-jetbrains'/);
    expect(readFileSync("app/layout.tsx", "utf8")).toMatch(/jetbrains\.variable/);
  });

  it("paints the light theme on paper with ink text, and keeps the WCAG and data-mode rules", () => {
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/\.theme-light \{[^}]*--background: #FBFAF7;[^}]*--foreground: #1C2430;/);
    expect(css).toContain("html:not(.dark) .text-gray-400");
    expect(css).toContain('[data-mode="calm"]');
    expect(css).toContain('[data-band="young"] [data-primary]');
  });
});

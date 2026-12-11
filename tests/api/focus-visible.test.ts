// @featuretrace:wcag-audit — AUD-wcag-1: one solid focus ring (role ink; role pill on dark grounds) that reads at 3:1 in Light, Gray and Dark, and never sits under a sticky bar.
// Layer: test
// Data flow: tests → app/globals.css (:focus-visible, scroll-padding) · lib/design/tokens.ts (ROLE_TINTS, TIER_SURFACES) · components/NotificationBell.tsx · static scan of app/, components/ (global)
// Related: app/globals.css
//          lib/design/tokens.ts
//          components/navigation/roleTint.ts
//          components/shell/SideNav.tsx
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import colors from "tailwindcss/colors";
import { ROLE_TINTS, TIER_SURFACES, tokens } from "@/lib/design/tokens";
import { roleTint } from "@/components/navigation/roleTint";
import { NotificationItem } from "@/components/NotificationBell";
import type { Notification } from "@/lib/notifications";

const CSS = readFileSync("app/globals.css", "utf8");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(name) ? [p] : [];
  });
}

/** WCAG relative luminance contrast of two #RRGGBB colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** The ground colours (--background, --surface*, background-color) declared in one flat CSS block (`.theme-gray { … }`). */
const hexesIn = (selector: string): string[] => {
  const start = CSS.indexOf(`${selector} {`);
  expect(start, `${selector} in globals.css`).toBeGreaterThanOrEqual(0);
  const block = CSS.slice(start + selector.length + 2, CSS.indexOf("}", start));
  expect(block, `${selector} must stay a flat block (no nested rules)`).not.toContain("{");
  return [...block.matchAll(/(?:--background|--surface[\w-]*|background-color):\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => m[1]);
};

/** The tints a page can carry: every role plus the neutral tint for pages outside a role shell. */
const TINTS = [...Object.values(ROLE_TINTS), roleTint(undefined)];

/** What sits next to a focused control in Light and Gray: page, card, subtle rows, active nav pill, age-band pages, Gray theme surfaces. */
const lightGrounds = (): string[] => [
  tokens.paper, tokens.surface, tokens.subtle,
  TIER_SURFACES.tier1.page, TIER_SURFACES.tier2.page, TIER_SURFACES.tier3.page,
  ...hexesIn(".theme-gray"), ...hexesIn("html.theme-gray [data-shell]"),
];

/** Dark theme surfaces (theme vars + the gray-700/800/900 the components use) and the teen sidebar in every theme. */
const darkGrounds = (): string[] => [
  ...hexesIn(".theme-dark"),
  colors.gray[700], colors.gray[800], colors.gray[900],
  TIER_SURFACES.tier3.sidebar, TIER_SURFACES.tier3.sidebarActive,
];

describe("negative", () => {
  it("the global ring is solid: no colour-mix, no transparency", () => {
    const rule = CSS.match(/^:focus-visible[^{]*\{[^}]*\}/m)?.[0] ?? "";
    expect(rule).toMatch(/outline:\s*3px solid var\(--role-ink/);
    expect(rule).not.toMatch(/color-mix|transparent|\/\s*0?\.\d/);
  });

  it("no hand-written focus ring overrides the global one (faint /40 rings, blue-300/400 on white)", () => {
    const offenders = ["app", "components"].flatMap(files).flatMap((f) =>
      (readFileSync(f, "utf8").match(/(?<!has-\[\.card-link:)focus-visible:ring-\S+/g) ?? []).map((m) => `${f}: ${m}`),
    );
    expect(offenders).toEqual([]);
  });

  it("rings drawn around a card or choice use the role ink (pill in Dark), never the role bar colour", () => {
    const offenders = ["app", "components"].flatMap(files).flatMap((f) =>
      (readFileSync(f, "utf8").match(/focus-visible\]:ring-\[var\(--role[,)]\S*/g) ?? []).map((m) => `${f}: ${m}`),
    );
    expect(offenders).toEqual([]);
  });

  it("the bell item and the auto-graded switch keep the outline", () => {
    const html = renderToStaticMarkup(h(NotificationItem, { n: note(), onOpen: () => {} }));
    expect(html).not.toContain("outline-none");
    const sw = readFileSync("app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx", "utf8").match(/role="switch"[\s\S]{0,400}/)?.[0] ?? "";
    expect(sw).not.toContain("focus:outline-none");
  });
});

describe("positive", () => {
  it("every role's ink reads at 3:1 against every Light and Gray ground, and its own pill", () => {
    const grounds = lightGrounds();
    expect(grounds.length).toBeGreaterThan(6);
    for (const t of TINTS) for (const g of [...grounds, t.pill]) expect(contrast(t.ink, g), `${t.ink} on ${g}`).toBeGreaterThanOrEqual(3);
  });

  it("Dark and the dark teen sidebar use the role pill: 3:1 against every dark ground", () => {
    expect(CSS).toMatch(/html\.dark :focus-visible[^{]*\{[^}]*outline-color:\s*var\(--role-pill/);
    const grounds = darkGrounds();
    expect(grounds.length).toBeGreaterThan(6);
    for (const t of TINTS) for (const g of grounds) expect(contrast(t.pill, g), `${t.pill} on ${g}`).toBeGreaterThanOrEqual(3);
  });

  it("the dark sidebar's nav and account button opt into the light ring; its white account popover does not", () => {
    expect(CSS).toMatch(/\.focus-light :focus-visible/);
    const nav = readFileSync("components/shell/SideNav.tsx", "utf8");
    expect(nav).toMatch(/dark \? "focus-light/);
    expect(readFileSync("components/shell/AccountMenu.tsx", "utf8")).toMatch(/dark \? "focus-light/);
  });
});

describe("edge", () => {
  it("focus scrolled into view clears the sticky bars: 64 px staff bar, 120–128 px parent and 9–13 headers, the young rail at the bottom", () => {
    const rem = (sel: string, prop: string) => Number(CSS.match(new RegExp(`${sel.replace(/[[\]().*"]/g, "\\$&")}\\s*\\{[^}]*${prop}:\\s*([\\d.]+)rem`))?.[1] ?? 0) * 16;
    expect(rem("html", "scroll-padding-top")).toBeGreaterThanOrEqual(64 + 8);
    expect(rem('html:has([data-shell="parent"]), html:has([data-shell="middle"])', "scroll-padding-top")).toBeGreaterThanOrEqual(128 + 8);
    expect(rem('html:has([data-shell="young"])', "scroll-padding-bottom")).toBeGreaterThanOrEqual(75 + 8);
  });

  it("the jump-to-page box draws the ring on its label (the input itself has none)", () => {
    expect(readFileSync("components/shell/PageSearch.tsx", "utf8")).toMatch(/<label className="focus-ring /);
    expect(CSS).toMatch(/\.focus-ring:focus-within/);
  });
});

function note(over: Partial<Notification> = {}): Notification {
  return {
    id: "n1", type: "HELP_REQUEST", userId: "u1", title: "Help requested", message: "Sam needs help in Maths.",
    link: "/dashboard/tutor/help/h1", read: false, priority: "URGENT", createdAt: new Date("2026-12-10T01:00:00Z"), ...over,
  };
}

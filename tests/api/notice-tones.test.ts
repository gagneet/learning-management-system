// @featuretrace:notifications — NOT-3: one set of notice colours (NOTICE_TONES) behind Banner and FormMessage; no hand-written alert lines.
// Layer: test
// Data flow: tests → lib/design/tokens.ts NOTICE_TONES · components/ui/Banner.tsx (Banner, FormMessage) · static scan of app/, components/ (global)
// Related: components/ui/Banner.tsx
//          lib/design/tokens.ts
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NEED_STATES, NOTICE_TONES } from "@/lib/design/tokens";
import { Banner, FormMessage } from "@/components/ui/Banner";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.tsx$/.test(name) ? [p] : [];
  });
}

/** WCAG relative luminance contrast. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Files allowed to set role="alert" themselves: the shared components, the sign-in form's boxed error with its own icon,
 * the video call's full-screen connection overlay, and the public Book a demo form's focusable error summary. */
const ALLOWED = ["components/ui/Banner.tsx", "app/login/LoginForm.tsx", "components/video/MultiStudentVideoGrid.tsx", "app/contact/EnquiryForm.tsx"];

describe("negative", () => {
  it("no hand-written role=\"alert\" lines outside the shared components", () => {
    const offenders = ["app", "components"].flatMap(files)
      .filter((f) => !ALLOWED.some((a) => f.endsWith(a)))
      .filter((f) => /role=["']alert["']|role=\{[^}]*["']alert["']/.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("no toast that hides itself on a timer", () => {
    const offenders = ["app", "components"].flatMap(files).filter((f) => /setTimeout\(\(\) => setToast\(null\)/.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("Banner has no hex colours of its own", () => {
    expect(readFileSync("components/ui/Banner.tsx", "utf8")).not.toMatch(/#[0-9A-Fa-f]{6}/);
  });
});

describe("positive", () => {
  it("an error is an alert in the danger ink; a done message is a status in the success ink", () => {
    const err = renderToStaticMarkup(h(FormMessage, null, "Couldn't save. Try again."));
    expect(err).toMatch(/^<p role="alert" class="[^"]*text-notice-danger-ink/);
    const done = renderToStaticMarkup(h(FormMessage, { tone: "done" }, "Saved."));
    expect(done).toMatch(/^<p role="status" class="[^"]*text-notice-success-ink/);
    expect(renderToStaticMarkup(h(FormMessage, { as: "span", size: "xs" }, "No"))).toMatch(/^<span role="alert" class="[^"]*text-xs/);
  });

  it("Banner tones use the notice tokens", () => {
    expect(renderToStaticMarkup(h(Banner, { tone: "danger" }, "x"))).toContain("bg-notice-danger-tint");
    expect(renderToStaticMarkup(h(Banner, { tone: "success" }, "x"))).toContain("text-notice-success-ink");
    expect(renderToStaticMarkup(h(Banner, { tone: "warning" }, "x"))).toContain("bg-notice-warning-tint");
    expect(renderToStaticMarkup(h(Banner, { tone: "info" }, "x"))).toContain("bg-notice-info-tint");
  });

  it("tints come from the need states", () => {
    expect(NOTICE_TONES.danger.tint).toBe(NEED_STATES.help.tint);
    expect(NOTICE_TONES.warning.tint).toBe(NEED_STATES.stuck.tint);
    expect(NOTICE_TONES.info.tint).toBe(NEED_STATES.waiting.tint);
    expect(NOTICE_TONES.success.tint).toBe(NEED_STATES.on_track.tint);
  });
});

describe("edge", () => {
  it("an empty message renders nothing", () => {
    expect(renderToStaticMarkup(h(FormMessage, null, ""))).toBe("");
    expect(renderToStaticMarkup(h(FormMessage, null, null))).toBe("");
    expect(renderToStaticMarkup(h(FormMessage, null, 0))).toBe("");
  });

  it("every tone's ink reads at 4.5:1 on its tint and on white", () => {
    for (const [tone, t] of Object.entries(NOTICE_TONES)) {
      expect(contrast(t.ink, t.tint), tone).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.ink, "#FFFFFF"), tone).toBeGreaterThanOrEqual(4.5);
    }
  });
});

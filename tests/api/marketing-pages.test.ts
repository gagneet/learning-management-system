// @featuretrace:marketing-site — Public site: feature data, the feature template, the home page body and the login aside.
// Layer: test
// Related: lib/marketing/features.ts, components/marketing/*.tsx, app/page.tsx, app/features/[slug]/page.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FEATURES, FEATURE_SLUGS, featureBySlug, relatedFeatures } from "@/lib/marketing/features";
import { FeatureTemplate } from "@/components/marketing/FeatureTemplate";
import { FeatureIndex } from "@/components/marketing/FeatureIndex";
import { HomeContent } from "@/components/marketing/HomeContent";
import { DocSection, Bullets } from "@/components/marketing/Prose";
import { SESSION_STEPS } from "@/components/marketing/HowItWorks";
import { existsSync, readFileSync } from "node:fs";

// WEB-9: calls to action read the session; these pages are rendered signed out.
vi.mock("next-auth/react", () => ({ useSession: () => ({ status: "unauthenticated", data: null }) }));
vi.mock("@/components/marketing/MarketingSession", () => ({ MarketingSession: ({ children }: { children: unknown }) => children }));

const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;

describe("feature data", () => {
  it("covers the seven existing feature routes", () => {
    expect([...FEATURE_SLUGS].sort()).toEqual(
      ["academic-intelligence", "course-management", "financial-tracking", "gamification", "live-sessions", "multi-centre", "role-based-access"],
    );
  });
  it("every feature has an intro, a screenshot caption and exactly three points", () => {
    for (const f of FEATURES) {
      expect(f.intro.length).toBeGreaterThan(40);
      expect(f.screenshot.length).toBeGreaterThan(5);
      expect(f.points).toHaveLength(3);
    }
  });
  it("related features exist, exclude the page itself and have no duplicates", () => {
    for (const f of FEATURES) {
      const rel = relatedFeatures(f.slug);
      expect(rel.length).toBe(3);
      expect(rel.map((r) => r.slug)).not.toContain(f.slug);
      expect(new Set(rel.map((r) => r.slug)).size).toBe(rel.length);
    }
  });
  it("featureBySlug returns undefined for unknown slugs", () => {
    expect(featureBySlug("gamification")?.title).toBe("Gamification");
    expect(featureBySlug("pricing")).toBeUndefined();
  });
  it("makes no invented claims (customers, statistics, pricing)", () => {
    const text = JSON.stringify(FEATURES).toLowerCase();
    for (const banned of ["leaderboard", "thousands", "hundreds of", "150+", "stripe", "paypal", "$", "testimonial", "customers"]) {
      expect(text).not.toContain(banned);
    }
  });
});

describe("FeatureTemplate", () => {
  const f = featureBySlug("live-sessions")!;
  const html = renderToStaticMarkup(h(FeatureTemplate, { feature: f }));
  it("one main, one h1 (the feature name), three points and a screenshot slot", () => {
    expect(count(html, /<main\b/g)).toBe(1);
    expect(count(html, /<h1\b/g)).toBe(1);
    expect(html).toMatch(/<h1[^>]*>Live Sessions<\/h1>/);
    expect(count(html, /data-point/g)).toBe(3);
    expect(html).toContain("<figure");
    expect(html).toContain(f.screenshot);
  });
  it("links to its related features and the sign-in page, no emoji", () => {
    for (const r of relatedFeatures(f.slug)) expect(html).toContain(`href="/features/${r.slug}"`);
    expect(html).toContain('href="/login"');
    expect(html).not.toMatch(/\p{Emoji_Presentation}/u);
  });
});

describe("FeatureIndex", () => {
  it("lists all seven features as links with one h1", () => {
    const html = renderToStaticMarkup(h(FeatureIndex));
    expect(count(html, /<h1\b/g)).toBe(1);
    for (const slug of FEATURE_SLUGS) expect(html).toContain(`href="/features/${slug}"`);
  });
});

describe("HomeContent (WEB-4)", () => {
  const html = renderToStaticMarkup(h(HomeContent));
  it("one main and one h1", () => {
    expect(count(html, /<main\b/g)).toBe(1);
    expect(count(html, /<h1\b/g)).toBe(1);
  });
  it("leads to the demo form, not to sign-in", () => {
    expect(html).not.toContain("Get Started Free");
    expect(html).toMatch(/href="\/contact#book"[^>]*>Book a demo</);
    expect(html).toMatch(/href="#try"[^>]*>Try a question</);
  });
  it("speaks to parents, children and centres, and links every feature page", () => {
    for (const heading of ["For parents:", "For kids:", "How a session works", "For other tutoring centres", "Questions parents ask"]) {
      expect(html).toContain(heading);
    }
    for (const slug of FEATURE_SLUGS) expect(html).toContain(`href="/features/${slug}"`);
  });
  it("FAQ answers open with native details/summary", () => {
    expect(count(html, /<details\b/g)).toBeGreaterThanOrEqual(5);
    expect(count(html, /<summary\b/g)).toBe(count(html, /<details\b/g));
  });
  it("the stepper renders every step for child and parent on the server; only one is shown", () => {
    for (const s of SESSION_STEPS) {
      expect(html).toContain(s.child.replace(/'/g, "&#x27;"));
      expect(html).toContain(s.parent.replace(/'/g, "&#x27;"));
    }
    expect(count(html, /aria-pressed="true" aria-controls="how-panel"/g)).toBe(1);
  });
  it("Pip is decorative and only flutters through the reduced-motion-guarded class", () => {
    expect(html).toMatch(/<svg[^>]*class="pip-flutter[^"]*"[^>]*aria-hidden="true"/);
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*\.pip-flutter/);
  });
  it("Try a question renders a real question with no answer key in the page", () => {
    expect(html).toContain('id="try"');
    expect(html).toContain("Check my answer");
    expect(html).not.toMatch(/"(hint|explanation|expectedAnswers)"/);
  });
  it("has no video section while the explainer URLs are unset", () => {
    expect(html).not.toContain("Watch how it works");
    expect(html).not.toContain("<video");
  });
  it("screenshots are real files with alt text", () => {
    for (const src of ["/marketing/parent-session.jpg", "/marketing/student-help.jpg"]) {
      expect(existsSync(`public${src}`)).toBe(true);
    }
    expect(html).not.toMatch(/<img(?![^>]*alt="[^"]+")[^>]*>/);
  });
  it("makes no invented claims and has no emoji", () => {
    const lower = html.replace(/<[^>]+>/g, " ").toLowerCase(); // visible text only (image URLs are percent-encoded)
    for (const banned of ["thousands of", "hundreds of", "testimonial", "worldwide", "per month", "leaderboard", "award-winning", "trusted by", "%"]) {
      expect(lower).not.toContain(banned);
    }
    expect(html).not.toMatch(/\p{Emoji_Presentation}/u);
  });
});

describe("Prose helpers", () => {
  it("DocSection gives its h2 the id the contents sidebar links to", () => {
    const html = renderToStaticMarkup(h(DocSection, { id: "rights", title: "Your rights" }, h(Bullets, { items: ["Access", "Correction"] })));
    expect(html).toMatch(/<h2 id="rights"[^>]*>Your rights<\/h2>/);
    expect(count(html, /<li\b/g)).toBe(2);
  });
});

describe("LoginAside", () => {
  it("is a labelled complementary region whose logo links home", async () => {
    const { LoginAside } = await import("@/components/marketing/LoginAside");
    const html = renderToStaticMarkup(h(LoginAside));
    expect(html).toMatch(/<aside[^>]*aria-label="About AetherLearn"/);
    const home = html.match(/<a [^>]*aria-label="AetherLearn home"[^>]*>/)?.[0] ?? "";
    expect(home).toContain('href="/"');
    expect(count(html, /<h1\b/g)).toBe(0);
  });
});

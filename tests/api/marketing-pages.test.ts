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

describe("HomeContent", () => {
  const html = renderToStaticMarkup(h(HomeContent));
  it("one main and one h1", () => {
    expect(count(html, /<main\b/g)).toBe(1);
    expect(count(html, /<h1\b/g)).toBe(1);
  });
  it("keeps the Get Started Free and Explore Features calls to action, once each", () => {
    expect(count(html, />Get Started Free</g)).toBe(1);
    expect(count(html, />Explore Features</g)).toBe(1);
    expect(html).toMatch(/href="\/login"[^>]*>Get Started Free/);
    expect(html).toMatch(/href="\/features"[^>]*>Explore Features/);
  });
  it("has the role stories, hybrid sessions, proof and every feature page", () => {
    for (const heading of ["For tutors and centres", "For families", "For students", "How hybrid sessions work", "Built to be trusted"]) {
      expect(html).toContain(heading);
    }
    expect(html).toContain("6 or fewer");
    for (const slug of FEATURE_SLUGS) expect(html).toContain(`href="/features/${slug}"`);
  });
  it("makes no invented claims and has no emoji", () => {
    const lower = html.toLowerCase();
    for (const banned of ["thousands", "hundreds of", "testimonial", "worldwide", "per month", "leaderboard"]) expect(lower).not.toContain(banned);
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

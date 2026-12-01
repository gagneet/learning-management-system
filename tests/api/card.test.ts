// @featuretrace:ui-card — Card primitive markup: one primary link named by the title, nothing nested in it, static tiles stay static.
// Layer: test
// Related: components/ui/Card.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Card, LinkCard, StatTile } from "@/components/ui/Card";

const anchors = (html: string) => html.match(/<a\b[^>]*>[\s\S]*?<\/a>/g) ?? [];
const text = (html: string) => html.replace(/<[^>]+>/g, "");

describe("LinkCard", () => {
  const html = renderToStaticMarkup(
    h(LinkCard, {
      href: "/x/1", title: "Ava Smith", description: "Needs help with fractions", badge: "2 new",
      actions: [h("button", { key: "b", type: "button" }, "Join"), h("a", { key: "a", href: "/x/1/edit" }, "Edit")],
    }),
  );

  it("negative: no button or link is nested inside the primary link", () => {
    for (const a of anchors(html)) expect(a.slice(2)).not.toMatch(/<a\b|<button\b/);
  });
  it("positive: exactly one primary (stretched) link, named by the title only", () => {
    const primary = anchors(html).filter((a) => a.includes("card-link"));
    expect(primary).toHaveLength(1);
    expect(primary[0]).toContain('href="/x/1"');
    expect(text(primary[0])).toBe("Ava Smith");
  });
  it("secondary actions sit above the stretched link", () => {
    expect(html).toMatch(/class="relative z-10[^"]*"><button/);
  });
  it("edge: no translate/scale hover (the tap target must not move)", () => {
    expect(html).not.toMatch(/translate|scale-/);
  });
});

describe("StatTile and Card", () => {
  it("negative: StatTile without href renders no link and no hover style", () => {
    const html = renderToStaticMarkup(h(StatTile, { value: 3, label: "Sessions today" }));
    expect(anchors(html)).toHaveLength(0);
    expect(html).not.toContain("hover:");
  });
  it("positive: StatTile with href is one link named by its label", () => {
    const html = renderToStaticMarkup(h(StatTile, { value: 3, label: "Sessions today", href: "/s" }));
    expect(anchors(html).map(text)).toEqual(["Sessions today"]);
    expect(text(html)).toContain("3");
  });
  it("Card is static", () => {
    const html = renderToStaticMarkup(h(Card, null, "hello"));
    expect(html).not.toMatch(/hover:|<a\b/);
  });
});

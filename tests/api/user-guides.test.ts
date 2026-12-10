// @featuretrace:user-guides — GD-2: the role guides render inside the app from the Markdown in docs/user-guides/roles/.
// Layer: test
// Data flow: docs/user-guides/roles/*.md → parseMarkdown → GuideMarkdown (global)
// Related: lib/guides.ts, components/guides/GuideMarkdown.tsx, app/docs/[role]/page.tsx, components/shell/AccountMenu.tsx
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GUIDES, guideHref, isGuideSlug, parseMarkdown } from "@/lib/guides";
import GuideMarkdown from "@/components/guides/GuideMarkdown";

const read = (slug: string) => readFileSync(path.join(process.cwd(), "docs/user-guides/roles", `${slug}.md`), "utf8");
const render = (md: string) => renderToStaticMarkup(h(GuideMarkdown, { blocks: parseMarkdown(md) }));

describe("guide slugs", () => {
  it("negative: an unknown or path-like slug is not a guide (the page 404s)", () => {
    for (const s of ["nope", "README", "../../.env", "parent.md", ""]) expect(isGuideSlug(s)).toBe(false);
  });
  it("positive: the Help link for each role goes to that role's guide", () => {
    expect(guideHref("PARENT")).toBe("/docs/parent");
    expect(guideHref("STUDENT")).toBe("/docs/student");
    expect(guideHref("TEACHER")).toBe("/docs/tutor");
    expect(guideHref("CENTER_ADMIN")).toBe("/docs/centre-admin");
    expect(guideHref("CENTER_SUPERVISOR")).toBe("/docs/supervisor");
    expect(guideHref("FINANCE_ADMIN")).toBe("/docs/finance-admin");
    expect(guideHref("ASSESSOR")).toBe("/docs/assessor");
    expect(guideHref("SUPER_ADMIN")).toBe("/docs/super-admin");
    expect(guideHref("SOMETHING_ELSE")).toBe("/docs");
  });
});

describe("every guide renders", () => {
  for (const g of GUIDES) {
    it(`positive: ${g.slug} renders its own heading`, () => {
      const md = read(g.slug);
      const title = md.match(/^# (.+)$/m)?.[1];
      expect(title).toBeTruthy();
      expect(render(md)).toContain(`>${title!.replace(/&/g, "&amp;")}</h1>`);
    });
  }
  it("positive: headings, nested lists and tables come through", () => {
    const html = render(read("tutor"));
    expect(html).toMatch(/<h2 id="[a-z0-9-]+"/);
    expect(html).toMatch(/<ol[^>]*>[\s\S]*<ul[^>]*>[\s\S]*<\/ul>[\s\S]*<\/ol>/);
    expect(html).toContain("<strong>");
  });
  it("positive: links between guides stay inside the app", () => {
    const html = render(read("student-tour"));
    expect(html).toContain('href="/docs/student"');
  });
  it("negative: links outside the guide set render as plain text, not broken links", () => {
    const html = render("See [the plan](../../../tasks/guides/README.md) and [Parent](parent.md#payments).");
    expect(html).not.toContain("tasks/guides");
    expect(html).toContain("the plan");
    expect(html).toContain('href="/docs/parent#payments"');
  });
});

describe("raw HTML and odd input", () => {
  it("negative: raw HTML in a guide is escaped, not rendered", () => {
    const html = render('# Hi\n\n<script>alert(1)</script> and <img src=x onerror="x()">\n\n- <b>bold?</b>');
    expect(html).not.toMatch(/<script|<img|<b>/);
    expect(html).toContain("&lt;script&gt;");
  });
  it("negative: a javascript: link is not a link", () => {
    expect(render("[x](javascript:alert(1))")).not.toContain("href");
  });
  it("edge: a table wider than a phone scrolls inside its own box", () => {
    const html = render("| A | B |\n|---|---|\n| 1 | 2 |");
    expect(html).toMatch(/<div class="[^"]*overflow-x-auto[^"]*"><table/);
    expect(html).toContain("<th");
    expect(html).toContain("<td");
  });
  it("edge: wrapped lines join into one paragraph or list item", () => {
    const blocks = parseMarkdown("One line\nand the next.\n\n1. First\n   still first\n   - nested");
    expect(blocks[0]).toEqual({ kind: "p", text: "One line and the next." });
    expect(blocks[1]).toMatchObject({ kind: "list", ordered: true, items: [{ text: "First still first", lists: [{ ordered: false, items: [{ text: "nested" }] }] }] });
  });
});

describe("Help in the account menu", () => {
  it("positive: the menu's Help link is the signed-in role's guide", () => {
    const src = readFileSync(path.join(process.cwd(), "components/shell/AccountMenu.tsx"), "utf8");
    expect(src).toMatch(/<Link href=\{guideHref\(user\.role\)\}[^>]*>\s*<CircleHelp[^>]*\/> Help\s*<\/Link>/);
  });
});

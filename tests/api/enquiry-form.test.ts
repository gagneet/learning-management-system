// @featuretrace:marketing-site — WEB-2: the Book a demo form on /contact and the header's demo link on phones.
// Layer: test
// Related: app/contact/EnquiryForm.tsx, app/contact/page.tsx, components/Header.tsx, lib/marketing/enquiry.ts
import { createElement as h, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { HONEYPOT } from "@/lib/marketing/enquiry";

vi.mock("@/components/Header", () => ({ default: () => h("header", null, "header") }));
vi.mock("@/components/marketing/MarketingSession", () => ({ MarketingSession: ({ children }: { children: unknown }) => children })); // WEB-9: async server session; tested in marketing-session.test.ts
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

async function contactHtml(): Promise<string> {
  const mod = await import("@/app/contact/page");
  return renderToStaticMarkup((mod.default as () => ReactElement)());
}

describe("/contact Book a demo form", () => {
  it("replaces the mailto demo button with a form under #book", async () => {
    const html = await contactHtml();
    expect(html).not.toContain("Demo%20request");
    expect(html).toMatch(/id="book"/);
    expect(html).toMatch(/<form[^>]*>/);
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>Book a demo</);
    expect(html).not.toMatch(/type="password"/);
  });

  it("labels every field", async () => {
    const html = await contactHtml();
    for (const id of ["name", "email", "phone", "yearLevel", "location", "message"]) {
      expect(html).toContain(`for="enquiry-${id}"`);
      expect(html).toContain(`id="enquiry-${id}"`);
    }
    expect(html).toContain('<legend class="block text-[13px] font-medium text-ink-2 dark:text-gray-200">I am a</legend>');
  });

  it("asks for consent with a link to the enquiries privacy notice", async () => {
    const html = await contactHtml();
    expect(html).toMatch(/type="checkbox"[^>]*name="consent"|name="consent"[^>]*type="checkbox"/);
    expect(html).toContain('href="/privacy#enquiries"');
  });

  it("hides the honeypot from people, keyboards and screen readers", async () => {
    const html = await contactHtml();
    expect(html).toMatch(new RegExp(`<div aria-hidden="true"[^>]*><label[^>]*>Leave this empty</label><input[^>]*name="${HONEYPOT}"`));
    expect(html).toMatch(new RegExp(`<input[^>]*name="${HONEYPOT}"[^>]*tabindex="-1"|<input[^>]*tabindex="-1"[^>]*name="${HONEYPOT}"`, "i"));
  });

  it("the privacy page has the enquiries section the form links to", async () => {
    const mod = await import("@/app/privacy/page");
    const html = renderToStaticMarkup((mod.default as () => ReactElement)());
    expect(html).toContain('id="enquiries"');
    expect(html).toContain("Australian Privacy Principles");
  });
});

describe("Header demo link", () => {
  it("is in the phone menu as well as the pill, and goes to the form", () => {
    const src = readFileSync("components/Header.tsx", "utf8");
    expect(src.match(/href="\/contact#book"/g)?.length).toBe(2);
  });
});

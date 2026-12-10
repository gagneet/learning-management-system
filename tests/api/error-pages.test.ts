// @featuretrace:notifications — NOT-5: a crash or a bad address shows a page in the house style with a way back.
// Layer: test
// Data flow: tests → app/error.tsx, app/not-found.tsx (auth mocked) (global)
// Related: app/error.tsx
//          app/not-found.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const auth = vi.fn();
vi.mock("@/lib/auth", () => ({ auth: () => auth() }));

import ErrorPage from "@/app/error";
import NotFound from "@/app/not-found";

const boom = Object.assign(new Error("relation \"User\" does not exist at /srv/app/lib/x.ts:12"), { digest: "D1G35T" });
const renderError = () => renderToStaticMarkup(h(ErrorPage, { error: boom, reset: () => {} }));
const renderNotFound = async () => renderToStaticMarkup(await NotFound());
const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;

describe("negative", () => {
  it("the error page never shows the error's message, stack or digest", () => {
    const html = renderError();
    expect(html).not.toContain("relation");
    expect(html).not.toContain("/srv/app");
    expect(html).not.toContain("D1G35T");
  });
});

describe("positive", () => {
  it("error page: one h1, Try again, and a Home link", () => {
    const html = renderError();
    expect(count(html, /<h1/g)).toBe(1);
    expect(html).toContain("Something went wrong on this page.");
    expect(html).toMatch(/<button[^>]*>Try again<\/button>/);
    expect(html).toMatch(/href="\/dashboard"[^>]*>Home</);
  });

  it("not-found for a signed-in tutor: one h1, Home is the tutor's home, and Help", async () => {
    auth.mockResolvedValue({ user: { id: "u1", role: "TEACHER" } });
    const html = await renderNotFound();
    expect(count(html, /<h1/g)).toBe(1);
    expect(html).toContain("We couldn&#x27;t find that page.");
    expect(html).toMatch(/href="\/dashboard\/tutor"[^>]*>Home</);
    expect(html).toMatch(/href="\/support"[^>]*>Help</);
    expect(html).not.toContain('href="/login"');
  });
});

describe("edge", () => {
  it("a signed-out visitor on not-found gets a Sign in link and the public home", async () => {
    auth.mockResolvedValue(null);
    const html = await renderNotFound();
    expect(html).toMatch(/href="\/login"[^>]*>Sign in</);
    expect(html).toMatch(/href="\/"[^>]*>Home</);
  });
});

describe("edge: a crash inside the dashboard keeps the sidebar and header", () => {
  it("app/dashboard/error.tsx is the same safe page, so the dashboard layout stays around it", async () => {
    const DashboardError = (await import("@/app/dashboard/error")).default;
    expect(DashboardError).toBe(ErrorPage);
  });
});

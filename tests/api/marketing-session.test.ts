// @featuretrace:wayfinding — WEB-9: the public header's server HTML already shows the visitor's state (no flash, works without JS).
// Layer: test
// Data flow: auth() + User row → MarketingSession → SessionProvider → Header HTML (global)
// Related: components/marketing/MarketingSession.tsx, lib/visitor-session.ts, components/Header.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Header from "@/components/Header";
import { DashboardOr } from "@/components/marketing/DashboardOr";
import { MarketingSession } from "@/components/marketing/MarketingSession";

// The real next-auth/react SessionProvider and useSession; only the server session and the User row are stubbed.
const auth = vi.fn();
const findUnique = vi.fn();
vi.mock("@/lib/auth", () => ({ auth: () => auth() }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: (a: unknown) => findUnique(a) } } }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const PARENT = { user: { id: "u1", name: "Pat Parent", email: "p@lms.com", role: "PARENT" }, expires: "2099-01-01T00:00:00.000Z" };

async function serverHtml(): Promise<string> {
  const demo = h(DashboardOr, { className: "pill" }, h("a", { href: "/contact#book" }, "Book a demo"));
  return renderToStaticMarkup(await MarketingSession({ children: h("div", null, h(Header), demo) }));
}

describe("MarketingSession (WEB-9)", () => {
  beforeEach(() => {
    auth.mockReset();
    findUnique.mockReset();
  });
  it("negative: signed out, the server HTML has Sign In and Book a demo, no dashboard link", async () => {
    auth.mockResolvedValue(null);
    const html = await serverHtml();
    expect(html).toContain(">Sign In<");
    expect(html).toContain("Book a demo");
    expect(html).not.toContain("Go to dashboard");
    expect(findUnique).not.toHaveBeenCalled();
  });
  it("positive: signed in, the server HTML has Go to dashboard and no Book a demo", async () => {
    auth.mockResolvedValue(PARENT);
    findUnique.mockResolvedValue({ name: "Pat Parent", deactivatedAt: null });
    const html = await serverHtml();
    expect(html).toMatch(/href="\/dashboard\/parent"[^>]*>Go to dashboard</);
    expect(html).not.toContain("Book a demo");
    expect(html).not.toContain(">Sign In<");
  });
  it("edge: a deactivated user with an old cookie is shown the signed-out page", async () => {
    auth.mockResolvedValue(PARENT);
    findUnique.mockResolvedValue({ name: "Pat Parent", deactivatedAt: new Date() });
    const html = await serverHtml();
    expect(html).toContain("Book a demo");
    expect(html).not.toContain("Go to dashboard");
  });
  it("edge: a database error still renders the page, signed out", async () => {
    auth.mockResolvedValue(PARENT);
    findUnique.mockRejectedValue(new Error("connection refused"));
    const html = await serverHtml();
    expect(html).toContain(">Sign In<");
    expect(html).not.toContain("Go to dashboard");
  });
});

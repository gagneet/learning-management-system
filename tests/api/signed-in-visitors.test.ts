// @featuretrace:wayfinding — WEB-9: signed-in visitors on the public site (header, account menu, /login, demo buttons).
// Layer: test
// Data flow: session (useSession / auth()) → Header, AccountMenu, DashboardOr, /login (global)
// Related: components/Header.tsx, components/shell/AccountMenu.tsx, components/marketing/DashboardOr.tsx, app/login/page.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

type SessionState = { status: "loading" | "authenticated" | "unauthenticated"; data: { user: { name: string; email: string; role: string } } | null };
const state: { session: SessionState } = { session: { status: "unauthenticated", data: null } };

vi.mock("next-auth/react", () => ({
  useSession: () => state.session,
  signIn: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const auth = vi.fn();
const findUnique = vi.fn();
vi.mock("@/lib/auth", () => ({ auth: () => auth(), signOut: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: (a: unknown) => findUnique(a) } } }));

const parent: SessionState = { status: "authenticated", data: { user: { name: "Pat Parent", email: "p@lms.com", role: "PARENT" } } };
const signedOut: SessionState = { status: "unauthenticated", data: null };
const loading: SessionState = { status: "loading", data: null };

async function header(s: SessionState) {
  state.session = s;
  const { default: Header } = await import("@/components/Header");
  return renderToStaticMarkup(h(Header));
}

describe("Header (WEB-9)", () => {
  it("negative: a signed-out visitor sees Sign In and Book a demo, no dashboard link", async () => {
    const html = await header(signedOut);
    expect(html).toContain('href="/login"');
    expect(html).toContain("Book a demo");
    expect(html).not.toContain("Go to dashboard");
  });
  it("positive: signed in, the phone menu has Go to dashboard (no Book a demo)", async () => {
    const html = await header(parent);
    const menu = html.slice(html.indexOf("<details"), html.indexOf("</details>"));
    expect(menu).toMatch(/href="\/dashboard\/parent"[^>]*>Go to dashboard</);
    expect(menu).not.toContain("Book a demo");
    expect(html).not.toContain(">Sign In<");
  });
  it("edge: while the session loads, neither state is shown (no flash), only a placeholder", async () => {
    const html = await header(loading);
    expect(html).not.toContain(">Sign In<");
    expect(html).not.toContain("Book a demo");
    expect(html).not.toContain("Go to dashboard");
    expect(html).toContain('data-session="loading"');
  });
});

describe("DashboardOr (hero and demo band)", () => {
  async function render(s: SessionState) {
    state.session = s;
    const { DashboardOr } = await import("@/components/marketing/DashboardOr");
    return renderToStaticMarkup(h(DashboardOr, { className: "pill" }, h("a", { href: "/contact#book" }, "Book a demo")));
  }
  it("negative: signed out keeps Book a demo", async () => {
    expect(await render(signedOut)).toBe('<a href="/contact#book">Book a demo</a>');
  });
  it("positive: signed in shows Go to dashboard for the role", async () => {
    expect(await render(parent)).toBe('<a class="pill" href="/dashboard/parent">Go to dashboard</a>');
  });
  it("edge: loading keeps the space but hides the button from sight and from assistive tech", async () => {
    const html = await render(loading);
    expect(html).toMatch(/^<span aria-hidden="true" class="invisible">/);
  });
});

describe("/login when signed in (WEB-9)", () => {
  async function login() {
    const { default: LoginPage } = await import("@/app/login/page");
    return renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({}) }));
  }
  beforeEach(() => {
    auth.mockReset();
    findUnique.mockReset();
  });
  it("negative: signed out gets the form", async () => {
    auth.mockResolvedValue(null);
    const html = await login();
    expect(html).toContain("Welcome back");
    expect(html).not.toContain("signed in as");
  });
  it("positive: signed in gets the notice, Go to dashboard and Sign out, no form", async () => {
    auth.mockResolvedValue({ user: { id: "u1", role: "PARENT", name: "Pat Parent" } });
    findUnique.mockResolvedValue({ name: "Pat Parent", role: "PARENT", deactivatedAt: null });
    const html = await login();
    expect(html).toContain("You&#x27;re signed in as Pat Parent.");
    expect(html).toMatch(/href="\/dashboard\/parent"[^>]*>Go to dashboard</);
    expect(html).toContain("Sign out");
    expect(html).not.toContain('type="password"');
  });
  it("edge: a deactivated user with an old cookie sees the form, not the notice", async () => {
    auth.mockResolvedValue({ user: { id: "u1", role: "PARENT", name: "Pat Parent" } });
    findUnique.mockResolvedValue({ name: "Pat Parent", role: "PARENT", deactivatedAt: new Date() });
    const html = await login();
    expect(html).toContain('type="password"');
    expect(html).not.toContain("signed in as");
  });
});

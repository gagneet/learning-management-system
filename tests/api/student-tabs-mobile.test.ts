// @featuretrace:app-shell — Review 3 (M-8): the ages 9–13 top bar on a phone: tabs under Menu, Help always shown.
// Layer: test
// Data flow: tests → StudentTabs (renderToStaticMarkup) (global)
// Related: components/shell/StudentTabs.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import StudentTabs from "@/components/shell/StudentTabs";

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard/student", useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

const user = { name: "Leo Ortiz", email: "l@x", role: "STUDENT" as const };
const html = renderToStaticMarkup(h(StudentTabs, { user }));
const items = (cls: (c: string) => boolean) =>
  [...html.matchAll(/<li class="([^"]*)"><a [^>]*href="([^"]+)"/g)].filter((m) => cls(m[1])).map((m) => m[2]);

describe("ages 9–13 top bar on a phone (review 3, M-8)", () => {
  it("negative: below 640 px no tab sits in the top row, so the row never scrolls sideways", () => {
    const top = items((c) => c.includes("shrink-0"));
    expect(top.length).toBeGreaterThan(0);
    for (const m of html.matchAll(/<li class="(shrink-0[^"]*)"><a /g)) expect(m[1]).toMatch(/(^|\s)hidden sm:block/);
  });
  it("positive: every tab is also in the menu, shown there only below 640 px; the menu says Menu on a phone", () => {
    const top = items((c) => c.includes("shrink-0"));
    const phoneOnly = items((c) => c.split(" ").includes("sm:hidden"));
    expect(phoneOnly).toEqual(top);
    expect(html).toMatch(/<span class="sm:hidden">Menu<\/span>/);
  });
  it("edge: the help button shows at every width (it says Help on a phone)", () => {
    const help = html.match(/<a [^>]*href="\/dashboard\/student\/help"[^>]*>/)?.[0] ?? "";
    expect(help).not.toMatch(/class="hidden /);
    expect(help).not.toMatch(/ hidden sm:inline-flex/);
    expect(html).toMatch(/<span class="hidden sm:inline">Ask for <\/span>Help/);
  });
});

describe("ages 9–13 top bar with no extra pages (review 3, M-8, review comment)", () => {
  it("edge: with every item a tab, the menu still renders on a phone and hides from 640 px", async () => {
    vi.resetModules();
    vi.doMock("@/components/dashboard/config/dashboardActions", async (orig) => {
      const real = await orig<typeof import("@/components/dashboard/config/dashboardActions")>();
      return { ...real, getNavForRole: (role: Parameters<typeof real.getNavForRole>[0]) => real.getNavForRole(role).filter((n) => n.primary) };
    });
    const { default: Tabs } = await import("@/components/shell/StudentTabs");
    const only = renderToStaticMarkup(h(Tabs, { user }));
    expect(only).toMatch(/<li class="relative shrink-0 sm:hidden"><details/);
    expect(only).toMatch(/<li class="sm:hidden"><a [^>]*href="\/dashboard\/student"/);
    vi.doUnmock("@/components/dashboard/config/dashboardActions");
  });
});


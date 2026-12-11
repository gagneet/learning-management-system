// @featuretrace:app-shell — AUD-wcag-3: the phone / 200 % zoom nav drawer is a native modal <dialog> (focus in, background inert, Escape closes, focus back on "Open menu"); account menu and bulk placement return focus.
// Layer: test
// Data flow: tests → components/shell/SideNav.tsx (drawer) · TopBar.tsx ("Open menu") · AccountMenu.tsx (Escape) · app/dashboard/tutor/assessment/AssessmentGridClient.tsx (BulkPlaceModal) (global)
// Related: components/shell/SideNav.tsx
//          components/shell/TopBar.tsx
//          components/shell/ShellUI.tsx
//          tests/a11y-nav-drawer.spec.ts
import { readFileSync } from "node:fs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const shell = vi.hoisted(() => ({ navOpen: false, setNavOpen: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard/tutor/students", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/shell/ShellUI", () => ({ useShellUI: () => shell }));
vi.mock("@/components/NotificationBell", () => ({ default: () => null }));

import SideNav from "@/components/shell/SideNav";
import TopBar from "@/components/shell/TopBar";

const user = { name: "Tess Tutor", email: "t@lms.com", role: "TEACHER" };
const drawer = (html: string) => html.match(/<dialog[\s\S]*<\/dialog>/)?.[0] ?? "";

describe("negative", () => {
  it("closed: the drawer is an empty <dialog>, not a fixed overlay div with a button backdrop", () => {
    shell.navOpen = false;
    const html = renderToStaticMarkup(h(SideNav, { user }));
    expect(drawer(html)).toMatch(/^<dialog[^>]*aria-label="Menu"/);
    expect(drawer(html)).not.toContain("<a ");
    expect(html).not.toContain("fixed inset-0");
  });

  it("\"Open menu\" says whether the drawer is open, and that it opens a dialog", () => {
    shell.navOpen = false;
    const closed = renderToStaticMarkup(h(TopBar, { role: "TEACHER" }));
    expect(closed).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-label="Open menu"|<button[^>]*aria-label="Open menu"[^>]*aria-expanded="false"/);
    expect(closed).toMatch(/aria-haspopup="dialog"/);
    shell.navOpen = true;
    expect(renderToStaticMarkup(h(TopBar, { role: "TEACHER" }))).toMatch(/aria-expanded="true"/);
  });
});

describe("positive", () => {
  it("open: the dialog holds the nav, the account menu and one Close button", () => {
    shell.navOpen = true;
    const d = drawer(renderToStaticMarkup(h(SideNav, { user })));
    expect(d).toContain('aria-label="Main"');
    expect(d).toContain('href="/dashboard/tutor/students"');
    expect(d.match(/aria-label="Close menu"/g) ?? []).toHaveLength(1);
    expect(d).toContain("account menu");
  });

  it("the drawer is opened with showModal and closing it (Escape, backdrop, Close) clears navOpen", () => {
    const src = readFileSync("components/shell/SideNav.tsx", "utf8");
    expect(src).toMatch(/\.showModal\(\)/);
    expect(src).toMatch(/onClose=\{\(\) => setNavOpen\(false\)\}/);
    expect(src).toMatch(/e\.target === e\.currentTarget/);
  });
});

describe("edge", () => {
  it("the dark teen drawer keeps its dark surface and the light focus ring", () => {
    shell.navOpen = true;
    const d = drawer(renderToStaticMarkup(h(SideNav, { user: { ...user, role: "STUDENT" }, dark: true })));
    expect(d).toContain("bg-[#1A1F27]");
    expect(d).toContain("focus-light");
  });

  it("Escape in the account menu closes the menu only, and puts focus back on its button", () => {
    const src = readFileSync("components/shell/AccountMenu.tsx", "utf8");
    expect(src).toMatch(/e\.key !== "Escape"\) return;[\s\S]{0,100}preventDefault\(\)[\s\S]{0,200}button\.current\?\.focus\(\)/);
  });

  it("bulk placement is a native modal dialog too (Low 4)", () => {
    const src = readFileSync("app/dashboard/tutor/assessment/AssessmentGridClient.tsx", "utf8");
    expect(src).not.toMatch(/role="dialog"/);
    expect(src).toMatch(/<dialog[\s\S]{0,300}aria-labelledby="bulk-title"/);
    expect(src).toMatch(/\.showModal\(\)/);
  });

  it("a successful placement never unmounts the open dialog: it shows the result, and Done closes it natively", () => {
    const src = readFileSync("app/dashboard/tutor/assessment/AssessmentGridClient.tsx", "utf8");
    const success = src.match(/const handleBulkSuccess = [^;]*;/)?.[0] ?? "";
    expect(success).not.toContain("setShowBulkModal(false)");
    expect(src).toMatch(/placed \? \(\s*<button type="button" onClick=\{close\}[^>]*>Done</);
  });
});

// @featuretrace:wayfinding — Breadcrumb trail and back target for every page, derived from one route map.
// Layer: test
// Data flow: tests → lib/navigation.ts (roleHome, crumbsFor, backFor) (global)
// Related: lib/navigation.ts
//          components/navigation/Wayfinding.tsx
import { backFor, crumbsFor, roleHome } from "@/lib/navigation";

const trail = (path: string, role: string, names: Record<string, string> = {}) =>
  crumbsFor(path, role, names).map((c) => `${c.label}=${c.href}`);

describe("roleHome", () => {
  it("sends each role to its own dashboard", () => {
    expect(roleHome("STUDENT")).toBe("/dashboard/student");
    expect(roleHome("TEACHER")).toBe("/dashboard/tutor");
    expect(roleHome("PARENT")).toBe("/dashboard/parent");
    expect(roleHome("CENTER_ADMIN")).toBe("/dashboard/supervisor");
    expect(roleHome("CENTER_SUPERVISOR")).toBe("/dashboard/supervisor");
    expect(roleHome("FINANCE_ADMIN")).toBe("/dashboard/supervisor");
    expect(roleHome("SUPER_ADMIN")).toBe("/dashboard");
    expect(roleHome(undefined)).toBe("/");
  });
});

describe("crumbsFor", () => {
  it("is just Home on a role's own dashboard", () => {
    expect(trail("/dashboard/tutor", "TEACHER")).toEqual(["Home=/dashboard/tutor"]);
    expect(trail("/dashboard", "SUPER_ADMIN")).toEqual(["Home=/dashboard"]);
  });

  it("starts at the viewer's home, whatever section the page lives in", () => {
    expect(trail("/dashboard/tutor/students", "CENTER_SUPERVISOR")).toEqual([
      "Home=/dashboard/supervisor",
      "My Students=/dashboard/tutor/students",
    ]);
    expect(trail("/admin/users", "SUPER_ADMIN")).toEqual(["Home=/dashboard", "Users=/admin/users"]);
  });

  it("uses the page's name for a record, and a plain noun until it arrives", () => {
    const path = "/dashboard/tutor/students/cmabc/assessment";
    expect(trail(path, "TEACHER")).toEqual([
      "Home=/dashboard/tutor",
      "My Students=/dashboard/tutor/students",
      "Student=/dashboard/tutor/students/cmabc",
      "Assessment=/dashboard/tutor/students/cmabc/assessment",
    ]);
    expect(trail(path, "TEACHER", { "/dashboard/tutor/students/cmabc": "Ava Smith" })[2]).toBe(
      "Ava Smith=/dashboard/tutor/students/cmabc",
    );
  });

  it("follows explicit parents where the folder above has no page", () => {
    expect(trail("/dashboard/tutor/attendance/s1", "TEACHER")).toEqual([
      "Home=/dashboard/tutor",
      "All Sessions=/dashboard/tutor/sessions",
      "Session=/dashboard/tutor/sessions/s1",
      "Attendance=/dashboard/tutor/attendance/s1",
    ]);
    expect(trail("/dashboard/tutor/homework/h1", "TEACHER").slice(1, 2)).toEqual(["Marking Queue=/dashboard/tutor/marking"]);
    expect(trail("/dashboard/supervisor/fees/invoices/i1", "FINANCE_ADMIN")).toEqual([
      "Home=/dashboard/supervisor",
      "Fees & Invoices=/dashboard/supervisor/fees",
      "Invoice=/dashboard/supervisor/fees/invoices/i1",
    ]);
    expect(trail("/dashboard/student/session/s1", "STUDENT").slice(1)).toEqual([
      "My Sessions=/dashboard/student/sessions",
      "Session=/dashboard/student/session/s1",
    ]);
  });

  it("covers every built dashboard and admin page with a real label", async () => {
    const { readdirSync, statSync } = await import("node:fs");
    const path = await import("node:path");
    const pages: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = path.join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (name === "page.tsx") pages.push("/" + path.relative("app", path.dirname(p)).split(path.sep).join("/"));
      }
    };
    walk("app/dashboard");
    walk("app/admin");
    for (const page of pages) {
      const concrete = page.replace(/\[(\w+)\]/g, "x1");
      const crumbs = crumbsFor(concrete, "SUPER_ADMIN", {});
      expect({ page, guessed: crumbs.some((c) => c.guessed) }).toEqual({ page, guessed: false });
    }
  });

  it("names the assessor's pages under the marking queue home", () => {
    const t = (p: string) => crumbsFor(p, "ASSESSOR", {}).map((c) => `${c.label}=${c.href}`);
    expect(t("/dashboard/assessor/promotions")).toEqual(["Home=/dashboard/assessor", "Promotion tests=/dashboard/assessor/promotions"]);
    expect(t("/dashboard/assessor/moderation").at(-1)).toBe("Moderation=/dashboard/assessor/moderation");
    expect(t("/dashboard/assessor/rubrics").at(-1)).toBe("Rubrics=/dashboard/assessor/rubrics");
    expect(t("/dashboard/assessor/turnaround").at(-1)).toBe("My turnaround=/dashboard/assessor/turnaround");
  });

  it("guesses a readable label for a path it doesn't know", () => {
    const crumbs = crumbsFor("/dashboard/tutor/some-new-page", "TEACHER", {});
    expect(crumbs.at(-1)).toMatchObject({ label: "Some new page", guessed: true });
  });
});

describe("backFor", () => {
  it("goes to the parent crumb, named", () => {
    expect(backFor(crumbsFor("/dashboard/tutor/students/x1", "TEACHER", {}))).toEqual({
      label: "My Students",
      href: "/dashboard/tutor/students",
    });
  });
  it("is absent on the home page", () => {
    expect(backFor(crumbsFor("/dashboard/parent", "PARENT", {}))).toBeNull();
  });
  it("is absent on the exercise and lesson players, which have their own Exit (WF-13: one way out)", () => {
    expect(backFor(crumbsFor("/dashboard/student/exercises/ex1", "STUDENT", {}))).toBeNull();
    expect(backFor(crumbsFor("/dashboard/student/assessment/p1/lesson/l1", "STUDENT", {}))).toBeNull();
    // negative: the pages around them keep their Back
    expect(backFor(crumbsFor("/dashboard/student/homework", "STUDENT", {}))).not.toBeNull();
    expect(backFor(crumbsFor("/dashboard/student/assessment/p1", "STUDENT", {}))).not.toBeNull();
  });
});

describe("header shortcuts", () => {
  it("every role gets 3–4 shortcuts, each one of its own cards, titled like the card", async () => {
    const { getActionCardsForRole, getShortcutsForRole } = await import("@/components/dashboard/config/dashboardActions");
    for (const role of ["STUDENT", "TEACHER", "PARENT", "CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN", "SUPER_ADMIN", "ASSESSOR"] as const) {
      const shortcuts = getShortcutsForRole(role);
      expect({ role, n: shortcuts.length >= 3 && shortcuts.length <= 4 }).toEqual({ role, n: true });
      const cards = getActionCardsForRole(role);
      for (const s of shortcuts) expect(cards.find((c) => c.href === s.href)?.title).toBe(s.title);
    }
  });
});

describe("parent top nav", () => {
  it("has a Sessions tab right after Overview (design: Overview, Sessions, …), named in the trail", async () => {
    const { getNavForRole, getShortcutsForRole } = await import("@/components/dashboard/config/dashboardActions");
    expect(getNavForRole("PARENT").slice(0, 2).map((n) => `${n.title}=${n.href}`)).toEqual(["Home=/dashboard/parent", "Sessions=/dashboard/parent/sessions"]);
    expect(getShortcutsForRole("PARENT")[0]).toEqual({ title: "Sessions", href: "/dashboard/parent/sessions" });
    expect(trail("/dashboard/parent/sessions", "PARENT")).toEqual(["Home=/dashboard/parent", "Sessions=/dashboard/parent/sessions"]);
    expect(crumbsFor("/dashboard/parent/sessions", "PARENT", {}).some((c) => c.guessed)).toBe(false);
  });
});

describe("explicit parents keep each id in its own slot", () => {
  it("a parent with renamed params never swaps values", () => {
    // /dashboard/tutor/attendance/[sessionId] → /dashboard/tutor/sessions/[id]: one unnamed id, filled by position.
    const c = crumbsFor("/dashboard/tutor/attendance/s-42", "TEACHER", {});
    expect(c.map((x) => x.href)).toContain("/dashboard/tutor/sessions/s-42");
  });

  it("every crumb in every explicit-parent trail is a concrete path", () => {
    for (const path of [
      "/dashboard/tutor/attendance/s-1",
      "/dashboard/tutor/students/st-1/assessment/report",
      "/dashboard/supervisor/fees/invoices/inv-1",
      "/admin/classes/c-1/schedule",
    ]) {
      for (const crumb of crumbsFor(path, "SUPER_ADMIN", {})) expect(crumb.href).not.toMatch(/\[/);
    }
  });
});

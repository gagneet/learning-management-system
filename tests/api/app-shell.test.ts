// @featuretrace:app-shell — Which shell each role/age gets, the nav it lists, and how the trail collapses.
// Layer: test
// Related: lib/navigation.ts
//          lib/student-band.ts
//          components/dashboard/config/dashboardActions.ts
//          components/shell/Breadcrumbs.tsx
//          components/Footer.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { studentTier } from "@/lib/student-band";
import { collapseCrumbs, shellFor } from "@/lib/navigation";
import { getActionCardsForRole, getNavForRole } from "@/components/dashboard/config/dashboardActions";
import { BreadcrumbTrail } from "@/components/shell/Breadcrumbs";
import { Footer } from "@/components/Footer";

const NOW = new Date("2026-12-02T00:00:00Z");
const dob = (iso: string) => new Date(iso);

describe("studentTier", () => {
  it("maps age to the three tiers: 5–8, 9–13, 14+", () => {
    expect(studentTier(dob("2019-01-01"), NOW, "Australia/Sydney")).toBe("tier1"); // 7
    expect(studentTier(dob("2018-01-05"), NOW, "Australia/Sydney")).toBe("tier1"); // 8.9
    expect(studentTier(dob("2017-12-01"), NOW, "Australia/Sydney")).toBe("tier2"); // 9 yesterday
    expect(studentTier(dob("2013-01-01"), NOW, "Australia/Sydney")).toBe("tier2"); // 13
    expect(studentTier(dob("2012-12-02"), NOW, "Australia/Sydney")).toBe("tier3"); // 14 today
    expect(studentTier(dob("2004-05-05"), NOW, "Australia/Sydney")).toBe("tier3"); // adult
  });
  it("never guesses a child is younger: missing, invalid or future DOB → tier3", () => {
    expect(studentTier(null, NOW, "Australia/Sydney")).toBe("tier3");
    expect(studentTier(undefined, NOW, "Australia/Sydney")).toBe("tier3");
    expect(studentTier(new Date("nope"), NOW, "Australia/Sydney")).toBe("tier3");
    expect(studentTier(dob("2030-01-01"), NOW, "Australia/Sydney")).toBe("tier3");
  });
});

describe("shellFor", () => {
  it("gives staff the sidebar shell, parents the top nav, students their tier", () => {
    for (const r of ["TEACHER", "CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN", "SUPER_ADMIN", "ASSESSOR"]) expect(shellFor(r), r).toBe("staff");
    expect(shellFor("PARENT")).toBe("parent");
    expect(shellFor("STUDENT", "tier1")).toBe("young");
    expect(shellFor("STUDENT", "tier2")).toBe("middle");
    expect(shellFor("STUDENT", "tier3")).toBe("teen");
    expect(shellFor("STUDENT")).toBe("teen");
  });
});

describe("getNavForRole", () => {
  it("starts with Home and uses the action cards' own titles and hrefs", () => {
    const nav = getNavForRole("TEACHER");
    expect(nav[0]).toMatchObject({ title: "Home", href: "/dashboard/tutor" });
    const cards = getActionCardsForRole("TEACHER");
    for (const item of nav.slice(1)) {
      expect(cards.find((c) => c.href === item.href)?.title, item.href).toBe(item.title);
    }
    // Every card is reachable (order differs: shortcuts come first).
    expect(nav.map((n) => n.href).sort()).toEqual([...new Set(["/dashboard/tutor", ...cards.map((c) => c.href)])].sort());
  });
  it("puts the role's shortcuts first, flagged primary", () => {
    const primary = getNavForRole("TEACHER").filter((n) => n.primary).map((n) => n.title);
    expect(primary).toEqual(["Home", "Today's Sessions", "My Students", "Marking Queue", "Help Requests"]);
  });
  it("the assessor's sidebar: the queue (Home), then promotion tests, moderation, rubrics and turnaround", () => {
    expect(getNavForRole("ASSESSOR").map((n) => `${n.title}=${n.href}`)).toEqual([
      "Home=/dashboard/assessor",
      "Promotion tests=/dashboard/assessor/promotions",
      "Moderation=/dashboard/assessor/moderation",
      "Rubrics=/dashboard/assessor/rubrics",
      "My turnaround=/dashboard/assessor/turnaround",
    ]);
  });
  it("OPS-7: tutors reach the Skill Map and centre admins and supervisors All Courses from the menu; finance doesn't get them", () => {
    const hrefs = (r: Parameters<typeof getNavForRole>[0]) => getNavForRole(r).map((n) => `${n.title}=${n.href}`);
    expect(hrefs("TEACHER")).toContain("Skill Map=/dashboard/tutor/skill-map");
    expect(hrefs("CENTER_ADMIN")).toContain("All Courses=/admin/courses");
    expect(hrefs("CENTER_SUPERVISOR")).toContain("All Courses=/admin/courses");
    expect(hrefs("FINANCE_ADMIN").some((h) => h.endsWith("=/admin/courses") || h.endsWith("skill-map"))).toBe(false);
  });
  it("every item has an icon component", () => {
    for (const r of ["STUDENT", "TEACHER", "PARENT", "CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN", "SUPER_ADMIN", "ASSESSOR"] as const) {
      for (const n of getNavForRole(r)) expect(typeof n.Icon === "function" || typeof n.Icon === "object", `${r} ${n.title}`).toBe(true);
    }
  });
});

describe("collapseCrumbs", () => {
  const c = (n: number) => Array.from({ length: n }, (_, i) => ({ label: `L${i}`, href: `/p${i}` }));
  it("keeps up to 4 crumbs as they are", () => {
    expect(collapseCrumbs(c(4))).toEqual({ head: c(4), hidden: [], tail: [] });
  });
  it("collapses the middle of 5+ into a hidden list, keeping Home, the parent and the current page", () => {
    const r = collapseCrumbs(c(6));
    expect(r.head.map((x) => x.label)).toEqual(["L0"]);
    expect(r.hidden.map((x) => x.label)).toEqual(["L1", "L2", "L3"]);
    expect(r.tail.map((x) => x.label)).toEqual(["L4", "L5"]);
  });
});

describe("BreadcrumbTrail", () => {
  const crumbs = [
    { label: "Home", href: "/dashboard/tutor" },
    { label: "My Students", href: "/dashboard/tutor/students" },
    { label: "Ava Smith", href: "/dashboard/tutor/students/a" },
  ];
  it("links every crumb but the last, which is the current page", () => {
    const html = renderToStaticMarkup(h(BreadcrumbTrail, { crumbs }));
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html.match(/<a\b/g)).toHaveLength(2);
    expect(html).toMatch(/aria-current="page"[^>]*>Ava Smith</);
  });
  it("shows a … menu holding the middle crumbs at 5+ levels", () => {
    const five = [...crumbs, { label: "Assessment", href: "/x/4" }, { label: "Report", href: "/x/5" }];
    const html = renderToStaticMarkup(h(BreadcrumbTrail, { crumbs: five }));
    expect(html).toContain("Show 2 more levels");
    expect(html).toContain('href="/dashboard/tutor/students"');
  });
});

describe("Footer variants keep the copy word for word", () => {
  it("app", () => {
    const html = renderToStaticMarkup(h(Footer, { variant: "app" }));
    expect(html).toContain("Changes you make are recorded in the audit log.");
    expect(html).toContain("How we protect your data");
  });
  it("middle-years student footer says who can see their work", () => {
    expect(renderToStaticMarkup(h(Footer, { variant: "student" }))).toContain("Your tutor and parent can see your progress.");
  });
  it("teen footer links what's shared", () => {
    expect(renderToStaticMarkup(h(Footer, { variant: "teen" }))).toContain("See what&#x27;s shared with your parent");
  });
  it("site footer keeps the columns", () => {
    const html = renderToStaticMarkup(h(Footer, {}));
    for (const s of ["About us", "Documentation", "Terms of service", "Every change is recorded for security and compliance."]) expect(html).toContain(s);
  });
});

describe("student shell follows the centre's rewards switch", () => {
  it("awards tab is listed by default and hidden when rewards are off", async () => {
    const { studentTabs } = await import("@/components/shell/StudentTabs");
    const { showsNavItem } = await import("@/components/shell/AccountMenu");
    const hrefs = (r?: boolean) => {
      const { tabs, more } = studentTabs(r === undefined ? {} : { rewards: r });
      return [...tabs, ...more].map((n) => n.href);
    };
    expect(hrefs()).toContain("/dashboard/student/gamification");
    expect(hrefs(true)).toContain("/dashboard/student/gamification");
    expect(hrefs(false)).not.toContain("/dashboard/student/gamification");
    expect(showsNavItem({ rewards: false }, "/dashboard/student/homework")).toBe(true);
  });
});

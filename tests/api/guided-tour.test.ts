// @featuretrace:user-guides — GD-3: the in-app tour follows the Markdown tours, points at real targets, and only shows when it should.
// Layer: test
// Data flow: docs/user-guides/roles/*-tour.md ↔ lib/tours.ts; POST /api/users/tour → User.accessibilitySettings.tourSeenAt (global)
// Related: lib/tours.ts, components/guides/GuidedTour.tsx, app/api/users/tour/route.ts
import type { Mock } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getNavForRole } from "@/components/dashboard/config/dashboardActions";
import { PARENT_TOUR, STUDENT_TOUR, offerTour, placeStops, targetSelectors, tourFor, tourSeen, withTourSeen, type TourStop } from "@/lib/tours";
import { POST } from "@/app/api/users/tour/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: vi.fn(), update: vi.fn() } } }));
const m = <T>(fn: T) => fn as unknown as Mock;

const ROOT = process.cwd();
const read = (p: string) => readFileSync(path.join(ROOT, p), "utf8");
const markdownIds = (file: string) => [...read(`docs/user-guides/roles/${file}`).matchAll(/^id: `([\w-]+)`$/gm)].map((x) => x[1]);

function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(path.join(ROOT, dir))) {
    const p = path.join(dir, name);
    if (statSync(path.join(ROOT, p)).isDirectory()) sources(p, out);
    else if (/\.tsx$/.test(name)) out.push(read(p));
  }
  return out;
}

describe("tour data matches the Markdown tours", () => {
  it("positive: every stop id in the Markdown is in the TS tour, in the same order", () => {
    expect(PARENT_TOUR.map((s) => s.id)).toEqual(markdownIds("parent-tour.md"));
    expect(STUDENT_TOUR.map((s) => s.id)).toEqual(markdownIds("student-tour.md"));
    expect(markdownIds("parent-tour.md")).toHaveLength(9);
  });
  it("positive: ages 5–8 get fewer stops (no My Sessions, lesson or Quick Check stops), with simpler words", () => {
    const young = tourFor("STUDENT", "tier1")!;
    expect(young.length).toBeLessThan(STUDENT_TOUR.length);
    expect(young.map((s) => s.id)).not.toContain("student-4-sessions");
    for (const s of young) expect(s.young).toBeTruthy();
    expect(tourFor("STUDENT", "tier3")).toHaveLength(9);
  });
});

describe("every target exists", () => {
  const app = [...sources("app"), ...sources("components")].join("\n");
  const shells = ["ParentNav", "StudentTabs", "YoungRail", "SideNav"].map((f) => read(`components/shell/${f}.tsx`));
  const check = (role: "PARENT" | "STUDENT", stops: TourStop[]) => {
    const hrefs = getNavForRole(role).map((n) => n.href);
    for (const s of stops) {
      if (!s.at) continue;
      if ("page" in s.at) expect(app.includes(`data-tour="${s.id}"`), s.id).toBe(true);
      else if ("menu" in s.at) for (const src of shells) expect(src).toContain('aria-label="Main"');
      else expect(hrefs, s.id).toContain(s.at.nav);
    }
  };
  it("positive: parent and student targets are on their pages", () => {
    check("PARENT", PARENT_TOUR);
    check("STUDENT", STUDENT_TOUR);
  });
  it("positive: the 5–8 rail has every link its tour points at", () => {
    const rail = read("components/shell/YoungRail.tsx");
    for (const s of tourFor("STUDENT", "tier1")!) if (s.at && "nav" in s.at) expect(rail, s.id).toContain(`"${s.at.nav}"`);
  });
  it("nav stops look in the main menu first, then anywhere", () => {
    expect(targetSelectors(PARENT_TOUR[2])).toEqual(['nav[aria-label="Main"] a[href="/dashboard/parent/permissions"]', 'a[href="/dashboard/parent/permissions"]']);
    expect(targetSelectors(PARENT_TOUR[0])).toEqual([]);
  });
});

describe("when the tour is offered", () => {
  it("negative: never to staff", () => {
    for (const role of ["TEACHER", "CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN", "ASSESSOR", "SUPER_ADMIN"]) {
      expect(tourFor(role)).toBeNull();
      expect(offerTour({ role, seen: false, live: false, replay: true })).toBe(false);
    }
  });
  it("negative: not again after Skip or Finish (seen), not during a live session (even as a replay)", () => {
    expect(offerTour({ role: "PARENT", seen: true, live: false, replay: false })).toBe(false);
    expect(offerTour({ role: "STUDENT", seen: false, live: true, replay: false })).toBe(false);
    expect(offerTour({ role: "STUDENT", seen: false, live: true, replay: true })).toBe(false);
  });
  it("positive: first visit, and a replay from Help", () => {
    expect(offerTour({ role: "STUDENT", seen: false, live: false, replay: false })).toBe(true);
    expect(offerTour({ role: "PARENT", seen: true, live: false, replay: true })).toBe(true);
  });
  it("edge: a missing page target is skipped, a folded-away nav target shows centred, nothing gets stuck", () => {
    const placed = placeStops(PARENT_TOUR, (s) => (s.at && "page" in s.at ? "missing" : s.id === "parent-9-payments" ? "hidden" : "shown"));
    expect(placed.map((p) => p.stop.id)).not.toContain("parent-4-progress");
    expect(placed.map((p) => p.stop.id)).not.toContain("parent-5-next-session");
    expect(placed.find((p) => p.stop.id === "parent-9-payments")).toEqual({ stop: PARENT_TOUR[8], anchored: false });
    expect(placed[0]).toEqual({ stop: PARENT_TOUR[0], anchored: false });
  });
  it("edge: the seen flag sits beside other preferences without losing them", () => {
    expect(tourSeen(null)).toBe(false);
    expect(tourSeen([1])).toBe(false);
    const next = withTourSeen({ fontSize: "large" }, new Date("2026-12-10T00:00:00Z"));
    expect(next).toEqual({ fontSize: "large", tourSeenAt: "2026-12-10T00:00:00.000Z" });
    expect(tourSeen(next)).toBe(true);
  });
});

describe("POST /api/users/tour", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m(prisma.user.findUnique).mockResolvedValue({ accessibilitySettings: { fontSize: "large" } });
  });
  it("negative: signed out → 401, staff → 403, nothing written", async () => {
    m(auth).mockResolvedValue(null);
    expect((await POST()).status).toBe(401);
    m(auth).mockResolvedValue({ user: { id: "t1", role: "TEACHER", centerId: "c1" } });
    expect((await POST()).status).toBe(403);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
  it("positive: marks the signed-in parent's own tour seen, keeping other settings", async () => {
    m(auth).mockResolvedValue({ user: { id: "p1", role: "PARENT", centerId: "c1" } });
    expect((await POST()).status).toBe(200);
    const arg = m(prisma.user.update).mock.calls[0][0];
    expect(arg.where).toEqual({ id: "p1" });
    expect(arg.data.accessibilitySettings).toMatchObject({ fontSize: "large", tourSeenAt: expect.any(String) });
  });
});

describe("replay from Help", () => {
  it("positive: the parent and student guides link to their Home with ?tour=1", () => {
    const src = read("app/docs/[role]/page.tsx");
    expect(src).toContain('parent: "/dashboard/parent?tour=1"');
    expect(src).toContain('student: "/dashboard/student?tour=1"');
  });
});

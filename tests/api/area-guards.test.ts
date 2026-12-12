// @featuretrace:area-guards — Each dashboard area's layout checks sign-in and role before its loading screen streams.
// Layer: test
// Data flow: auth() (mocked) → guardArea(area) → redirect() (mocked); app/dashboard/** layout.tsx / loading.tsx (filesystem) (global)
// Related: lib/area-guard.ts, app/dashboard/*/layout.tsx, app/dashboard/*/loading.tsx, components/dashboard/DashboardLoading.tsx
import { existsSync, globSync, readFileSync } from "node:fs";
import type { Role } from "@prisma/client";

const authMock = vi.fn();
vi.mock("@/lib/auth", () => ({ auth: () => authMock() }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));

const { guardArea, AREAS } = await import("@/lib/area-guard");

const as = (role: Role | null) => authMock.mockResolvedValue(role ? { user: { id: "u1", role, centerId: "c1" } } : null);
const ALL: Role[] = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN", "TEACHER", "ASSESSOR", "PARENT", "STUDENT"];
const allowed: Record<keyof typeof AREAS, Role[]> = {
  student: ["STUDENT"],
  parent: ["PARENT"],
  assessor: ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "ASSESSOR"],
  tutor: ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "TEACHER", "ASSESSOR"],
  supervisor: ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN", "TEACHER"],
};

describe("guardArea", () => {
  beforeEach(() => authMock.mockReset());

  it("negative: signed out goes to /login in every area", async () => {
    for (const area of Object.keys(AREAS) as (keyof typeof AREAS)[]) {
      as(null);
      await expect(guardArea(area)).rejects.toThrow("REDIRECT /login");
    }
  });

  for (const area of Object.keys(allowed) as (keyof typeof AREAS)[]) {
    it(`negative: a role outside the ${area} area goes to /dashboard`, async () => {
      for (const role of ALL.filter((r) => !allowed[area].includes(r))) {
        as(role);
        await expect(guardArea(area), `${role} in ${area}`).rejects.toThrow("REDIRECT /dashboard");
      }
    });
    it(`positive: every role of the ${area} area gets its session back`, async () => {
      for (const role of allowed[area]) {
        as(role);
        await expect(guardArea(area), `${role} in ${area}`).resolves.toMatchObject({ user: { role } });
      }
    });
  }
});

describe("layouts and loading screens", () => {
  for (const area of Object.keys(allowed)) {
    it(`positive: /dashboard/${area} has a guarding layout and a loading screen below it`, () => {
      expect(readFileSync(`app/dashboard/${area}/layout.tsx`, "utf8")).toMatch(new RegExp(`guardArea\\("${area}"\\)`));
      expect(readFileSync(`app/dashboard/${area}/loading.tsx`, "utf8")).toContain("DashboardLoading");
    });
  }

  it("negative: no loading screen above an area layout (it would stream before the role redirect)", () => {
    // /dashboard itself redirects each role to its Home, and profile/settings have no area guard.
    expect(existsSync("app/dashboard/loading.tsx")).toBe(false);
    const areas = Object.keys(allowed).map((a) => `app/dashboard/${a}/loading.tsx`);
    expect(globSync("app/dashboard/**/loading.tsx").sort()).toEqual(areas.sort());
  });
});

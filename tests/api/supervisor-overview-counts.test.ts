// @featuretrace:supervisor-analytics — AUD-performance-5 (P-M7): the overview counts active students and attendance in the
// database (count / groupBy), not by pulling every enrolment and attendance row. Same numbers on screen.
// Layer: test
// Data flow: loadSupervisorOverview (mocked Prisma) → KPIs "Active students" and "Attendance" (centre-scoped)
// Related: lib/supervisor/overview.ts, lib/supervisor-analytics.ts
import type { Mock } from "vitest";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { loadSupervisorOverview } from "@/lib/supervisor/overview";
import { attendanceRate, attendanceRateFromCounts, type Period } from "@/lib/supervisor-analytics";

vi.mock("@/lib/prisma", () => {
  const models = new Map<string, Record<string, Mock>>();
  const model = (name: string) => {
    if (!models.has(name)) {
      models.set(name, {
        findMany: vi.fn(async () => []),
        findUnique: vi.fn(async () => null),
        count: vi.fn(async () => 0),
        groupBy: vi.fn(async () => []),
      });
    }
    return models.get(name);
  };
  return { prisma: new Proxy({}, { get: (_t, name: string) => model(name) }) };
});
vi.mock("@/lib/supervisor-money", () => ({ canViewCentreMoney: vi.fn(async () => false) }));
vi.mock("@/lib/academic/route-helpers", () => ({ centreTimezone: vi.fn(async () => "Australia/Sydney") }));
vi.mock("@/lib/academic/promotion-readiness-db", () => ({
  levelKey: () => "",
  levelsWithoutTest: vi.fn(async () => new Set<string>()),
}));

type Db = Record<string, Record<string, Mock>>;
const db = prisma as unknown as Db;
const session = (role = "CENTER_SUPERVISOR") =>
  ({ user: { id: "u1", role, centerId: "c1", centerName: "Main Campus" }, expires: "" }) as unknown as Session;
const kpi = (v: Awaited<ReturnType<typeof loadSupervisorOverview>>, label: string) => v.kpis.find((k) => k.label === label);

beforeEach(() => {
  for (const m of Object.keys(db)) for (const fn of Object.values(db[m])) fn.mockClear();
});

describe("attendanceRateFromCounts", () => {
  it("gives the same rate as attendanceRate on the same records", () => {
    const lists = [
      ["PRESENT", "LATE", "ABSENT", "PENDING", "CANCELLED"],
      ["PRESENT", "PRESENT", "EXCUSED"],
      ["ABSENT"],
      ["PENDING"],
      [],
    ];
    for (const list of lists) {
      const counts = new Map<string, number>();
      for (const s of list) counts.set(s, (counts.get(s) ?? 0) + 1);
      const rows = [...counts].map(([status, _count]) => ({ status, _count }));
      expect(attendanceRateFromCounts(rows)).toBe(attendanceRate(list));
    }
  });
});

describe("loadSupervisorOverview counts (P-M7)", () => {
  it.each<Period>(["week", "term", "year"])("positive (%s): active students and attendance come from count/groupBy", async (period) => {
    db.user.count.mockResolvedValueOnce(7).mockResolvedValueOnce(4);
    db.attendanceRecord.groupBy
      .mockResolvedValueOnce([
        { status: "PRESENT", _count: 3 },
        { status: "LATE", _count: 1 },
        { status: "ABSENT", _count: 2 },
        { status: "PENDING", _count: 5 },
      ])
      .mockResolvedValueOnce([{ status: "PRESENT", _count: 1 }, { status: "ABSENT", _count: 1 }]);
    const v = await loadSupervisorOverview(session(), period);
    expect(kpi(v, "Active students")?.value).toBe("7");
    expect(kpi(v, "Active students")?.delta?.text).toMatch(/^\+3 /);
    // 4 of 6 marked = 66.7 % → "67%"; previous 50 % → +16.7 points
    expect(kpi(v, "Attendance")?.value).toBe("67%");
    expect(kpi(v, "Attendance")?.delta?.text).toMatch(/^\+16\.7 pts /);
  });

  it("negative: no enrolment rows, and no attendance rows for the KPIs", async () => {
    await loadSupervisorOverview(session("FINANCE_ADMIN"), "year");
    expect(db.studentSessionEnrollment.findMany).not.toHaveBeenCalled();
    // finance has no at-risk list, the only other reader of attendance rows
    expect(db.attendanceRecord.findMany).not.toHaveBeenCalled();
  });

  it("scoped to the user's centre, counting each student once", async () => {
    await loadSupervisorOverview(session(), "term");
    const [{ where }] = db.user.count.mock.calls[0] as [{ where: { studentSessionEnrollments: { some: { session: { centreId: string } } } } }];
    expect(where.studentSessionEnrollments.some.session.centreId).toBe("c1");
    const [args] = db.attendanceRecord.groupBy.mock.calls[0] as [{ by: string[]; where: { session: { centreId: string } } }];
    expect(args.by).toEqual(["status"]);
    expect(args.where.session.centreId).toBe("c1");
  });

  it("edge: an empty period shows 0 and —, with no divide-by-zero", async () => {
    const v = await loadSupervisorOverview(session(), "week");
    expect(kpi(v, "Active students")?.value).toBe("0");
    expect(kpi(v, "Attendance")?.value).toBe("—");
    expect(kpi(v, "Attendance")?.delta).toBeNull();
  });
});

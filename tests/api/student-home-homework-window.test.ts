// @featuretrace:student-home — AUD-logic-1 (P-L8): Student Home's homework list keeps current work, not the 30 oldest.
// Layer: test
// Data flow: in-memory homework rows → mocked prisma.homeworkAssignment.findMany (applies where/orderBy/take) → loadStudentHome (centre-scoped)
// Related: lib/student-home-data.ts, lib/student-home.ts
import type { HomeworkStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { loadStudentHome } from "@/lib/student-home-data";

const DAY = 86_400_000;
// Wed 2 Dec 2026, 15:00 in Sydney.
const NOW = new Date("2026-12-02T04:00:00Z");

interface Hw { id: string; status: HomeworkStatus; dueDate: Date }
let rows: Hw[] = [];

type Where = { OR?: ({ status?: { notIn: HomeworkStatus[] } } | { dueDate?: { gte: Date } })[] };
type OrderBy = { status?: "asc" } | { dueDate?: "asc" };
const STATUS_ORDER: HomeworkStatus[] = ["NOT_STARTED", "IN_PROGRESS", "SUBMITTED", "GRADED", "RETURNED"]; // Postgres enum order

vi.mock("@/lib/prisma", () => {
  const empty = () => ({ findMany: vi.fn(async () => []), findFirst: vi.fn(async () => null), findUnique: vi.fn(async () => null), count: vi.fn(async () => 0) });
  return {
    prisma: new Proxy({} as Record<string, unknown>, {
      get: (t, k: string) => (t[k] ??= k === "homeworkAssignment" ? { findMany: vi.fn() } : empty()),
    }),
  };
});
vi.mock("@/lib/academic/route-helpers", () => ({
  centreTimezone: vi.fn(async () => "Australia/Sydney"),
  dayRangeInZone: () => ({ start: new Date(NOW.getTime() - DAY), end: new Date(NOW.getTime() + DAY) }),
}));
vi.mock("@/lib/gamification-settings", () => ({ gamificationFor: vi.fn(async () => ({ enabled: false })) }));
vi.mock("@/lib/academic/promotion-readiness-db", () => ({ withLessonsRequired: vi.fn(async (p: unknown[]) => p) }));
vi.mock("@/lib/rewards/load", () => ({ groupGoalForStudent: vi.fn(async () => null) }));

beforeEach(() => {
  rows = [];
  const findMany = (prisma as unknown as { homeworkAssignment: { findMany: ReturnType<typeof vi.fn> } }).homeworkAssignment.findMany;
  findMany.mockImplementation(async ({ where, orderBy, take }: { where: Where; orderBy: OrderBy | OrderBy[]; take?: number }) => {
    const keep = (h: Hw) => !where.OR || where.OR.some((c) =>
      ("status" in c && c.status ? !c.status.notIn.includes(h.status) : false) || ("dueDate" in c && c.dueDate ? h.dueDate >= c.dueDate.gte : false));
    const orders = Array.isArray(orderBy) ? orderBy : [orderBy];
    const cmp = (a: Hw, b: Hw) => {
      for (const o of orders) {
        const d = "status" in o ? STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) : a.dueDate.getTime() - b.dueDate.getTime();
        if (d) return d;
      }
      return 0;
    };
    return rows.filter(keep).sort(cmp).slice(0, take).map((h) => ({
      ...h, totalScore: null, totalMaxScore: 10, exercise: { id: `e-${h.id}`, title: `Task ${h.id}` }, course: null, assignedBy: null, exercises: [],
    }));
  });
});

const load = () => loadStudentHome({ id: "s1", centerId: "c1" }, NOW);
const at = (days: number) => new Date(NOW.getTime() + days * DAY);

describe("Student Home homework list (P-L8)", () => {
  it("neg: 40 old handed-in assignments don't hide a current one", async () => {
    rows = Array.from({ length: 40 }, (_, i) => ({ id: `old${i}`, status: "GRADED" as const, dueDate: at(-60 - i) }));
    rows.push({ id: "now", status: "NOT_STARTED", dueDate: at(3) });
    const view = await load();
    expect(view.homework.map((h) => h.id)).toContain("now");
    expect(view.homework.some((h) => h.id.startsWith("old"))).toBe(false);
  });

  it("pos: due this week counts current open work", async () => {
    rows = [
      ...Array.from({ length: 35 }, (_, i) => ({ id: `old${i}`, status: "RETURNED" as const, dueDate: at(-30 - i) })),
      { id: "a", status: "NOT_STARTED", dueDate: at(1) },
      { id: "b", status: "IN_PROGRESS", dueDate: at(4) },
      { id: "c", status: "NOT_STARTED", dueDate: at(20) },
    ];
    const view = await load();
    expect(view.dueThisWeek).toEqual({ count: 2, soonest: "Due tomorrow: Task a" });
  });

  it("pos: recently handed-in work (within 14 days) still shows", async () => {
    rows = [{ id: "recent", status: "SUBMITTED", dueDate: at(-5) }, { id: "stale", status: "SUBMITTED", dueDate: at(-20) }];
    expect((await load()).homework.map((h) => h.id)).toEqual(["recent"]);
  });

  it("edge: an overdue not-started item older than 14 days still shows", async () => {
    rows = [{ id: "late", status: "NOT_STARTED", dueDate: at(-40) }];
    const view = await load();
    expect(view.homework).toEqual([expect.objectContaining({ id: "late", dueText: "Overdue" })]);
  });

  it("edge: 30 recent handed-in items don't push out open work due later", async () => {
    rows = Array.from({ length: 30 }, (_, i) => ({ id: `done${i}`, status: "GRADED" as const, dueDate: at(-1 - (i % 10)) }));
    rows.push({ id: "open", status: "IN_PROGRESS", dueDate: at(10) });
    expect((await load()).homework[0].id).toBe("open");
  });
});

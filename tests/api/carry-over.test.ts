// @featuretrace:carry-over — WF-3d: work not finished in a session (outcome Continue) starts the student's next booked plan.
// Layer: test
// Data flow: tests → lib/tutoring/carry-over.ts (mock transaction) (centre-scoped)
// Related: lib/tutoring/carry-over.ts
import type { Mock } from "vitest";
import type { Prisma } from "@prisma/client";
import { carryAfterWrapUp, carryOverInto, waitingWhere } from "@/lib/tutoring/carry-over";

const tx = {
  sessionPlanItem: { findMany: vi.fn(), findFirst: vi.fn(), createMany: vi.fn(), update: vi.fn(), deleteMany: vi.fn() },
  studentSessionEnrollment: { findFirst: vi.fn() },
};
const db = tx as unknown as Prisma.TransactionClient;
const items = tx.sessionPlanItem as Record<string, Mock>;

const waiting = (id: string, ageLessonId: string | null, continued: (string | null)[], minutes = 15) => ({
  id,
  kind: "COMPUTER",
  title: `Item ${id}`,
  plannedMinutes: minutes,
  exerciseId: `x-${id}`,
  ageLessonId,
  enrollment: { outcomes: continued.map((l) => ({ ageLessonId: l })) },
});

beforeEach(() => {
  vi.clearAllMocks();
  items.createMany.mockResolvedValue({ count: 0 });
  items.update.mockResolvedValue({});
  items.deleteMany.mockResolvedValue({ count: 0 });
});

describe("waitingWhere", () => {
  it("unfinished items of the student's Completed sessions in this centre, not carried into a session still on", () => {
    expect(waitingWhere("c1", "s1")).toEqual({
      centreId: "c1",
      status: { in: ["TODO", "IN_PROGRESS"] },
      enrollment: { studentId: "s1", session: { status: "COMPLETED" } },
      carriedTo: { none: { enrollment: { session: { status: { not: "CANCELLED" } } } } },
    });
  });
});

describe("carryOverInto", () => {
  it("copies only items whose lesson's outcome is Continue, first in the plan, linked to the original", async () => {
    items.findMany
      .mockResolvedValueOnce([waiting("a", "L1", ["L1"], 10), waiting("b", "L2", ["L1"]), waiting("c", null, [null], 5)])
      .mockResolvedValueOnce([
        { id: "new-a", plannedMinutes: 10 },
        { id: "new-c", plannedMinutes: 5 },
        { id: "p1", plannedMinutes: 20 },
      ]);
    items.findFirst.mockResolvedValue({ startMinute: 6 });

    expect(await carryOverInto(db, { centreId: "c1", studentId: "s1", enrollmentId: "next" })).toBe(2);

    expect(items.findMany.mock.calls[0][0].where).toMatchObject({ centreId: "c1", enrollmentId: { not: "next" } });
    const rows = items.createMany.mock.calls[0][0].data as Record<string, unknown>[];
    expect(rows.map((r) => [r.carriedFromId, r.order, r.enrollmentId, r.centreId, r.exerciseId])).toEqual([
      ["a", -2, "next", "c1", "x-a"],
      ["c", -1, "next", "c1", "x-c"],
    ]);
    expect(rows.every((r) => !("status" in r))).toBe(true); // new items start TODO (schema default)
    // Renumbered 1..n, back to back from the plan's first start (keeps the student's staggered start).
    expect(items.update.mock.calls.map((c) => [c[0].where.id, c[0].data])).toEqual([
      ["new-a", { order: 1, startMinute: 6 }],
      ["new-c", { order: 2, startMinute: 16 }],
      ["p1", { order: 3, startMinute: 21 }],
    ]);
  });

  it("nothing to carry → no writes", async () => {
    items.findMany.mockResolvedValueOnce([waiting("b", "L2", ["L1"])]);
    expect(await carryOverInto(db, { centreId: "c1", studentId: "s1", enrollmentId: "next" })).toBe(0);
    expect(items.createMany).not.toHaveBeenCalled();
    expect(items.update).not.toHaveBeenCalled();
  });
});

describe("carryAfterWrapUp", () => {
  const NOW = new Date("2026-12-08T07:00:00Z");

  it("carries into the student's next booked session in this centre", async () => {
    items.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([waiting("a", "L1", ["L1"])]).mockResolvedValueOnce([]);
    items.findFirst.mockResolvedValue(null);
    tx.studentSessionEnrollment.findFirst.mockResolvedValue({ id: "next" });
    await carryAfterWrapUp(db, { centreId: "c1", now: NOW, students: [{ enrollmentId: "e1", studentId: "s1" }] });
    expect(tx.studentSessionEnrollment.findFirst).toHaveBeenCalledWith({
      where: { studentId: "s1", session: { centreId: "c1", status: "SCHEDULED", startTime: { gt: NOW } } },
      select: { id: true },
      orderBy: { session: { startTime: "asc" } },
    });
    expect(items.createMany).toHaveBeenCalledTimes(1);
  });

  it("no next session booked yet → the work waits (nothing written)", async () => {
    items.findMany.mockResolvedValueOnce([]);
    tx.studentSessionEnrollment.findFirst.mockResolvedValue(null);
    await carryAfterWrapUp(db, { centreId: "c1", now: NOW, students: [{ enrollmentId: "e1", studentId: "s1" }] });
    expect(items.createMany).not.toHaveBeenCalled();
    expect(items.deleteMany).not.toHaveBeenCalled();
  });

  it("saving again takes back untouched copies in a scheduled session first, then carries by the new outcome", async () => {
    items.findMany
      .mockResolvedValueOnce([{ id: "copy1", enrollmentId: "next", startMinute: 6 }]) // earlier copies
      .mockResolvedValueOnce([{ id: "p1", plannedMinutes: 20 }]) // repack of next
      .mockResolvedValueOnce([]); // nothing waiting now (outcome changed to Advance)
    tx.studentSessionEnrollment.findFirst.mockResolvedValue({ id: "next" });
    await carryAfterWrapUp(db, { centreId: "c1", now: NOW, students: [{ enrollmentId: "e1", studentId: "s1" }] });
    expect(items.findMany.mock.calls[0][0].where).toEqual({
      carriedFrom: { enrollmentId: { in: ["e1"] } },
      status: "TODO",
      enrollment: { session: { status: { in: ["SCHEDULED", "LIVE"] } } },
    });
    expect(items.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["copy1"] } } });
    expect(items.update).toHaveBeenCalledWith({ where: { id: "p1" }, data: { order: 1, startMinute: 6 } });
    expect(items.createMany).not.toHaveBeenCalled();
  });
});

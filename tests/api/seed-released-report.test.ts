// @featuretrace:demo-seed — OPS-19: the seed leaves one released session report for parent1's child.
// Layer: test
// Data flow: fake db + mocked loadWrapUp → seedReleasedReport → saveReports (released) (centre-scoped)
// Related: prisma/seed-demo-extras.ts, lib/tutoring/session-report.ts, lib/tutoring/session-report-db.ts
import type { Mock } from "vitest";
import { loadWrapUp, type WrapUpStudent } from "@/lib/tutoring/wrap-up-load";
import { seedReleasedReport } from "@/prisma/seed-demo-extras";

vi.mock("@/lib/tutoring/wrap-up-load", () => ({ loadWrapUp: vi.fn() }));

const NOW = new Date("2026-12-09T05:00:00Z");
const lesson = { ageLessonId: "al1", title: "Lesson 3: Tens and ones", done: 8, total: 10, score: 80, firstTry: 70, answersShown: 0, suggested: "ADVANCE" as const, saved: null };
const student = (over: Partial<WrapUpStudent>): WrapUpStudent => ({
  enrollmentId: "e1", studentId: "kid", name: "Jane Student", endedAt: null, joinedAt: null, wrapUpAt: null, familyNote: null,
  attendance: "PRESENT", rules: { passMark: 80, timeFactor: 1.5 }, lessons: [lesson], ...over,
});

function fakeDb(candidates: { id: string; studentId: string; sessionId: string; session: { tutorId: string; endTime: Date | null } }[]) {
  const tx = {
    sessionOutcome: { deleteMany: vi.fn(async () => ({ count: 0 })), createMany: vi.fn(async () => ({ count: 1 })) },
    studentSessionEnrollment: { update: vi.fn(async () => ({})) },
    sessionReport: { findUnique: vi.fn(async () => null), create: vi.fn(async () => ({ id: "r1" })), updateMany: vi.fn() },
  };
  const db = {
    studentSessionEnrollment: { findMany: vi.fn(async () => candidates) },
    tutorStar: { findMany: vi.fn(async () => [{ reason: "KEPT_TRYING" }]) },
    $transaction: vi.fn(async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
  };
  return { db, tx };
}
const ctx = { centreId: "c1", parentEmail: "parent1@lms.com", now: NOW };
const cand = (id: string) => ({ id, studentId: "kid", sessionId: `s-${id}`, session: { tutorId: "t1", endTime: new Date("2026-12-08T07:00:00Z") } });

describe("seedReleasedReport", () => {
  it("positive: writes the outcome, the wrap-up and a RELEASED report built like the wrap-up route's", async () => {
    (loadWrapUp as Mock).mockResolvedValueOnce([student({})]);
    const { db, tx } = fakeDb([cand("e1")]);
    expect(await seedReleasedReport(db as never, ctx)).toBe("r1");
    expect(db.studentSessionEnrollment.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ student: { parent: { email: "parent1@lms.com" } } }),
    }));
    expect(tx.sessionOutcome.createMany).toHaveBeenCalledWith({ data: [expect.objectContaining({ enrollmentId: "e1", ageLessonId: "al1", outcome: "ADVANCE", suggested: "ADVANCE", centreId: "c1" })] });
    expect(tx.studentSessionEnrollment.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "e1" }, data: expect.objectContaining({ wrapUpById: "t1" }) }));
    const created = (tx.sessionReport.create as Mock).mock.calls[0][0].data;
    expect(created).toMatchObject({ status: "RELEASED", enrollmentId: "e1", centreId: "c1", releasedById: "t1" });
    expect(created.body).toMatchObject({ attended: true, attendance: "Attended", stars: ["Kept trying"] });
    expect(created.body.lessons[0]).toMatchObject({ title: lesson.title, next: "Moves on to the next lesson next time." });
    expect(created.familyNote).toMatch(/Jane/);
  });

  it("negative: skips an absent student and one with no lesson work; null when none qualifies", async () => {
    (loadWrapUp as Mock).mockResolvedValueOnce([student({ attendance: "ABSENT" })]).mockResolvedValueOnce([student({ lessons: [] })]);
    const { db, tx } = fakeDb([cand("a"), cand("b")]);
    expect(await seedReleasedReport(db as never, ctx)).toBeNull();
    expect(tx.sessionReport.create).not.toHaveBeenCalled();
  });

  it("edge: a Repeat suggestion keeps the staff reason the route requires; a missing suggestion is Not assessed", async () => {
    (loadWrapUp as Mock).mockResolvedValueOnce([student({ lessons: [{ ...lesson, suggested: "REPEAT" }, { ...lesson, ageLessonId: "al2", suggested: null }] })]);
    const { db, tx } = fakeDb([cand("e1")]);
    await seedReleasedReport(db as never, ctx);
    const rows = (tx.sessionOutcome.createMany as Mock).mock.calls[0][0].data;
    expect(rows[0]).toMatchObject({ outcome: "REPEAT", reason: expect.any(String) });
    expect(rows[1]).toMatchObject({ outcome: "NOT_ASSESSED", reason: null });
  });
});

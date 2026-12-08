// @featuretrace:outcome-progress — WF-3e: the wrap-up outcome drives the next plan; first-try accuracy beside the final score.
// Layer: test
// Data flow: tests → lib/tutoring/outcome-progress.ts (mock transaction), firstTryPercent, POST /api/v1/exercises/[id]/check (centre-scoped)
// Related: lib/tutoring/outcome-progress.ts
//          lib/tutoring/wrap-up.ts
//          app/api/v1/exercises/[id]/check/route.ts
import type { Mock } from "vitest";
import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { applyAdvances, type OutcomeChange } from "@/lib/tutoring/outcome-progress";
import { firstTryPercent, type WrapUpAttempt, type WrapUpItem } from "@/lib/tutoring/wrap-up";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { POST as check } from "@/app/api/v1/exercises/[id]/check/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { exerciseAttempt: { findUnique: vi.fn(), updateMany: vi.fn() } } }));

const tx = {
  ageAssessmentLesson: { findUnique: vi.fn(), findMany: vi.fn() },
  studentAgeAssessment: { findFirst: vi.fn(), update: vi.fn() },
  ageLessonCompletion: { findUnique: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
  studentSessionEnrollment: { findFirst: vi.fn() },
  sessionPlanItem: { findMany: vi.fn(), update: vi.fn() },
};
const db = tx as unknown as Prisma.TransactionClient;
const NOW = new Date("2026-12-08T07:00:00Z");
const LESSON4 = { id: "L4", title: "Fractions", assessmentAgeId: "age9", subject: "MATHEMATICS", lessonNumber: 4, exercises: [{ id: "x4" }] };
const LESSON5 = { id: "L5", title: "Decimals", assessmentAgeId: "age9", subject: "MATHEMATICS", lessonNumber: 5, centreId: null, exercises: [{ id: "x5" }] };
const PLACEMENT = { id: "pl1", studentId: "s1", subject: "MATHEMATICS", readyForPromotion: false, currentAgeId: "age9", currentLessonNumber: 4 };
const run = (changes: OutcomeChange[]) => applyAdvances(db, { centreId: "c1", sessionId: "sess1", now: NOW, byId: "t1", changes });
const change = (before: OutcomeChange["before"], after: OutcomeChange["after"], ageLessonId: string | null = "L4"): OutcomeChange => ({ studentId: "s1", ageLessonId, before, after });

beforeEach(() => {
  vi.clearAllMocks();
  tx.ageAssessmentLesson.findUnique.mockResolvedValue(LESSON4);
  tx.ageAssessmentLesson.findMany.mockResolvedValue([LESSON5]);
  tx.studentAgeAssessment.findFirst.mockResolvedValue(PLACEMENT);
  tx.ageLessonCompletion.findUnique.mockResolvedValue(null);
  tx.studentSessionEnrollment.findFirst.mockResolvedValue({ id: "next" });
  tx.sessionPlanItem.findMany.mockResolvedValue([
    { id: "p1", kind: "COMPUTER", title: "Fractions: computer practice", exerciseId: "x4" },
    { id: "p2", kind: "TUTOR_LED", title: "Fractions: with the tutor", exerciseId: null },
  ]);
});

describe("applyAdvances", () => {
  it("Advance: lesson completed for this session, placement to the next lesson, next booked plan re-pointed", async () => {
    expect(await run([change(null, "ADVANCE")])).toEqual([{ id: "pl1", studentId: "s1", subject: "MATHEMATICS", readyForPromotion: false, currentAgeId: "age9" }]);
    expect(tx.studentAgeAssessment.findFirst.mock.calls[0][0].where).toEqual({
      studentId: "s1", centreId: "c1", subject: "MATHEMATICS", currentAgeId: "age9", status: "ACTIVE",
    });
    expect(tx.ageLessonCompletion.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({ status: "COMPLETED", sessionId: "sess1", centreId: "c1", lessonId: "L4", placementId: "pl1" }),
    }));
    expect(tx.studentAgeAssessment.update).toHaveBeenCalledWith({ where: { id: "pl1" }, data: { currentLessonNumber: 5 } });
    expect(tx.sessionPlanItem.findMany.mock.calls[0][0].where).toEqual({ enrollmentId: "next", ageLessonId: "L4", carriedFromId: null, status: "TODO" });
    expect(tx.sessionPlanItem.update.mock.calls.map((c) => [c[0].where.id, c[0].data])).toEqual([
      ["p1", { ageLessonId: "L5", title: "Decimals: computer practice", exerciseId: "x5" }],
      ["p2", { ageLessonId: "L5", title: "Decimals: with the tutor" }],
    ]);
  });

  it("Repeat, Continue, Not assessed, an unchanged Advance or no lesson: nothing moves (Repeat = same lesson, same exercises)", async () => {
    expect(await run([change(null, "REPEAT"), change(null, "CONTINUE"), change("REPEAT", "NOT_ASSESSED"), change("ADVANCE", "ADVANCE"), change(null, "ADVANCE", null)])).toEqual([]);
    expect(tx.studentAgeAssessment.update).not.toHaveBeenCalled();
    expect(tx.ageLessonCompletion.upsert).not.toHaveBeenCalled();
  });

  it("changed from Advance: the session's completion removed, placement and next plan moved back", async () => {
    tx.studentAgeAssessment.findFirst.mockResolvedValue({ ...PLACEMENT, currentLessonNumber: 5 });
    tx.ageLessonCompletion.findUnique.mockResolvedValue(null);
    tx.sessionPlanItem.findMany.mockResolvedValue([{ id: "p1", kind: "COMPUTER", title: "Decimals: computer practice", exerciseId: "x5" }]);
    await run([change("ADVANCE", "REPEAT")]);
    expect(tx.ageLessonCompletion.deleteMany).toHaveBeenCalledWith({ where: { placementId: "pl1", lessonId: "L4", sessionId: "sess1", status: "COMPLETED" } });
    expect(tx.studentAgeAssessment.update).toHaveBeenCalledWith({ where: { id: "pl1" }, data: { currentLessonNumber: 4 } });
    expect(tx.sessionPlanItem.update).toHaveBeenCalledWith({ where: { id: "p1" }, data: { ageLessonId: "L4", title: "Fractions: computer practice", exerciseId: "x4" } });
  });

  it("edge: a lesson already marked keeps its mark; a lesson that is not the current one, or the level's last (R2-1), does not move the placement", async () => {
    tx.ageLessonCompletion.findUnique.mockResolvedValue({ status: "MARKED" });
    tx.studentAgeAssessment.findFirst.mockResolvedValue({ ...PLACEMENT, currentLessonNumber: 7 });
    await run([change(null, "ADVANCE")]);
    expect(tx.ageLessonCompletion.upsert).not.toHaveBeenCalled();
    expect(tx.studentAgeAssessment.update).not.toHaveBeenCalled();

    tx.ageAssessmentLesson.findUnique.mockResolvedValue({ ...LESSON4, lessonNumber: 6 });
    tx.studentAgeAssessment.findFirst.mockResolvedValue({ ...PLACEMENT, currentLessonNumber: 6 });
    tx.ageAssessmentLesson.findMany.mockResolvedValue([]); // the level has 6 lessons
    tx.ageLessonCompletion.findUnique.mockResolvedValue(null);
    await run([change(null, "ADVANCE")]);
    expect(tx.ageLessonCompletion.upsert).toHaveBeenCalledTimes(1);
    expect(tx.studentAgeAssessment.update).not.toHaveBeenCalled();
  });

  it("edge: several computer items keep their place in the lesson's exercise list", async () => {
    tx.ageAssessmentLesson.findUnique.mockResolvedValue({ ...LESSON4, exercises: [{ id: "x4" }, { id: "x4b" }] });
    tx.ageAssessmentLesson.findMany.mockResolvedValue([{ ...LESSON5, exercises: [{ id: "x5" }, { id: "x5b" }] }]);
    tx.sessionPlanItem.findMany.mockResolvedValue([
      { id: "p1", kind: "COMPUTER", title: "Fractions: computer practice", exerciseId: "x4" },
      { id: "p3", kind: "COMPUTER", title: "Fractions: more practice", exerciseId: "x4b" },
    ]);
    await run([change(null, "ADVANCE")]);
    expect(tx.sessionPlanItem.update.mock.calls.map((c) => c[0].data.exerciseId)).toEqual(["x5", "x5b"]);
  });

  it("edge: no active placement for that level in this centre → nothing", async () => {
    tx.studentAgeAssessment.findFirst.mockResolvedValue(null);
    expect(await run([change(null, "ADVANCE")])).toEqual([]);
    expect(tx.ageLessonCompletion.upsert).not.toHaveBeenCalled();
  });

  it("edge: no next session booked → the placement still moves, no plan change; no next lesson in the level → nothing moves", async () => {
    tx.studentSessionEnrollment.findFirst.mockResolvedValue(null);
    await run([change(null, "ADVANCE")]);
    expect(tx.studentAgeAssessment.update).toHaveBeenCalled();
    expect(tx.sessionPlanItem.update).not.toHaveBeenCalled();
    vi.clearAllMocks();
    tx.ageAssessmentLesson.findUnique.mockResolvedValue(LESSON4);
    tx.studentAgeAssessment.findFirst.mockResolvedValue(PLACEMENT);
    tx.ageAssessmentLesson.findMany.mockResolvedValue([]);
    await run([change(null, "ADVANCE")]);
    expect(tx.studentAgeAssessment.update).not.toHaveBeenCalled();
    expect(tx.sessionPlanItem.findMany).not.toHaveBeenCalled();
  });
});

describe("firstTryPercent", () => {
  const item = { id: "i1", kind: "COMPUTER", status: "DONE", title: "P", plannedMinutes: 10, startedAt: null, completedAt: null, exerciseId: "x1", ageLessonId: "L4", ageLesson: null, unmarkedPaper: 0 } as WrapUpItem;
  const attempt = (over: Partial<WrapUpAttempt>): WrapUpAttempt => ({ exerciseId: "x1", score: 4, maxScore: 4, status: "AUTO_GRADED", submittedAt: NOW, ...over });
  const answers = [0, 1, 2, 3].map((q) => ({ questionIndex: q, isCorrect: true }));

  it("a question checked wrong first counts wrong, even though the final answer is right", () => {
    expect(firstTryPercent([item], [attempt({ answers, firstTry: [{ questionIndex: 1, correct: false }, { questionIndex: 2, correct: true }] })])).toBe(75);
  });
  it("never checked → the final answer counts; nothing graded → null; malformed data ignored", () => {
    expect(firstTryPercent([item], [attempt({ answers })])).toBe(100);
    expect(firstTryPercent([item], [attempt({ answers, status: "SUBMITTED" })])).toBeNull();
    expect(firstTryPercent([item], [attempt({ answers: "nope", firstTry: 3 })])).toBeNull();
  });
});

describe("POST /api/v1/exercises/[id]/check: first try kept", () => {
  const MCQ = { exerciseType: "MULTIPLE_CHOICE", questions: [{ question: "2+2", options: ["3", "4"] }], expectedAnswers: [{ questionIndex: 0, answer: 1 }] };
  const post = () =>
    check(new NextRequest("http://x/api/v1/exercises/x1/check", { method: "POST", body: JSON.stringify({ attemptId: "a1", questionIndex: 0, answer: { selectedOption: 0 } }) }), {
      params: Promise.resolve({ id: "x1" }),
    });
  const attempt = prisma.exerciseAttempt as unknown as Record<"findUnique" | "updateMany", Mock>;

  beforeEach(() => (auth as Mock).mockResolvedValue({ user: { id: "s1", role: "STUDENT" } }));

  it("records the first verdict for a question", async () => {
    attempt.findUnique.mockResolvedValue({ studentId: "s1", exerciseId: "x1", status: "IN_PROGRESS", firstTry: null, exercise: MCQ });
    const res = await post();
    expect(res.status).toBe(200);
    // R2-8: the same write records the wrong try; with two options the answer is shown after one.
    expect(attempt.updateMany).toHaveBeenCalledWith({
      where: { id: "a1", status: "IN_PROGRESS" },
      data: { firstTry: [{ questionIndex: 0, correct: false }], itemSupport: [{ questionIndex: 0, wrong: 1, shown: true }] },
    });
  });

  it("a super admin previewing someone else's attempt records nothing", async () => {
    (auth as Mock).mockResolvedValue({ user: { id: "admin", role: "SUPER_ADMIN" } });
    attempt.findUnique.mockResolvedValue({ studentId: "s1", exerciseId: "x1", status: "IN_PROGRESS", firstTry: null, exercise: MCQ });
    expect((await post()).status).toBe(200);
    expect(attempt.updateMany).not.toHaveBeenCalled();
  });

  it("a second check of the same question changes nothing", async () => {
    attempt.updateMany.mockClear();
    const seen = { studentId: "s1", exerciseId: "x1", status: "IN_PROGRESS", firstTry: [{ questionIndex: 0, correct: false }], exercise: MCQ };
    attempt.findUnique.mockResolvedValue({ ...seen, itemSupport: [{ questionIndex: 0, wrong: 1, shown: true }] });
    expect((await post()).status).toBe(200);
    expect(attempt.updateMany).not.toHaveBeenCalled();
    // A later wrong try is counted (R2-8) but never rewrites the first verdict.
    const FOUR = { ...MCQ, questions: [{ question: "2+2", options: ["3", "4", "5", "6"] }] };
    attempt.findUnique.mockResolvedValue({ ...seen, exercise: FOUR, itemSupport: [{ questionIndex: 0, wrong: 1, shown: false }] });
    expect((await post()).status).toBe(200);
    expect(attempt.updateMany).toHaveBeenCalledWith({ where: { id: "a1", status: "IN_PROGRESS" }, data: { itemSupport: [{ questionIndex: 0, wrong: 2, shown: false }] } });
  });
});

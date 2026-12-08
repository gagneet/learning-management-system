// R2-1: refreshLessonProgress counts the level's own lessons, at the student's pass mark, and flags readiness once.
import type { Mock } from "vitest";
import { refreshLessonProgress, type PlacementForProgress } from "@/lib/academic/lesson-progress";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    ageLessonCompletion: { findMany: vi.fn() },
    ageAssessmentLesson: { findMany: vi.fn() },
    studentAgeAssessment: { update: vi.fn(), findUnique: vi.fn() },
    user: { findUnique: vi.fn() },
    notification: { create: vi.fn(() => Promise.resolve({})) },
  },
}));
vi.mock("@/lib/tutoring/mastery-rules-db", () => ({
  masteryRulesFor: vi.fn(async (_c: string, ids: string[]) => new Map(ids.map((id) => [id, { passMark: 80, timeFactor: 1.5 }]))),
}));

const P: PlacementForProgress = { id: "pl-1", studentId: "s-1", centreId: "c-1", subject: "MATHEMATICS", readyForPromotion: false, currentAgeId: "age-9" };
const lesson = (n: number, centreId: string | null = null) => ({ assessmentAgeId: "age-9", subject: "MATHEMATICS", lessonNumber: n, centreId });
const done = (n: number, pct: number | null, status = "MARKED") => ({ status, percentageScore: pct, score: pct, maxScore: 100, lesson: { lessonNumber: n } });

function setup(lessons: ReturnType<typeof lesson>[], completions: ReturnType<typeof done>[]) {
  (prisma.ageAssessmentLesson.findMany as Mock).mockResolvedValue(lessons);
  (prisma.ageLessonCompletion.findMany as Mock).mockResolvedValue(completions);
  (prisma.studentAgeAssessment.update as Mock).mockResolvedValue({});
  (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValue({ placedById: "t-1", currentAge: { displayLabel: "9.0", australianYear: "Year 4" } });
  (prisma.user.findUnique as Mock).mockResolvedValue({ name: "Leo" });
}
const six = [1, 2, 3, 4, 5, 6].map((n) => lesson(n));
const data = () => (prisma.studentAgeAssessment.update as Mock).mock.calls[0][0].data;

beforeEach(() => vi.clearAllMocks());

describe("refreshLessonProgress (R2-1)", () => {
  it("negative: 5 of 6 mastered is not ready", async () => {
    setup(six, [1, 2, 3, 4, 5].map((n) => done(n, 90)));
    expect(await refreshLessonProgress(P)).toBe(false);
    expect(data()).toEqual({ lessonsCompleted: 5 });
  });

  it("negative: 6 marked but one below the pass mark is not ready", async () => {
    setup(six, [...[1, 2, 3, 4, 5].map((n) => done(n, 90)), done(6, 61)]);
    expect(await refreshLessonProgress(P)).toBe(false);
    expect(data()).toEqual({ lessonsCompleted: 5 });
  });

  it("negative: a level with no lessons is never ready", async () => {
    setup([], []);
    expect(await refreshLessonProgress(P)).toBe(false);
    expect(data()).toEqual({ lessonsCompleted: 0 });
  });

  it("positive: 6 of 6 at or above the pass mark → ready, PROMOTION_PENDING, tutor notified", async () => {
    setup(six, [...[1, 2, 3, 4, 5].map((n) => done(n, 80)), done(6, null, "COMPLETED")]);
    expect(await refreshLessonProgress(P)).toBe(true);
    expect(data()).toEqual({ lessonsCompleted: 6, readyForPromotion: true, status: "PROMOTION_PENDING" });
    expect(prisma.notification.create).toHaveBeenCalledTimes(1);
  });

  it("edge: a centre lesson that replaces a platform lesson counts once", async () => {
    setup([...six, lesson(3, "c-1")], [...[1, 2, 3, 4, 5, 6].map((n) => done(n, 95)), done(3, 90)]);
    expect(await refreshLessonProgress(P)).toBe(true);
    expect(data().lessonsCompleted).toBe(6);
  });

  it("edge: already ready is not flagged or notified again", async () => {
    setup(six, [1, 2, 3, 4, 5, 6].map((n) => done(n, 95)));
    expect(await refreshLessonProgress({ ...P, readyForPromotion: true })).toBe(false);
    expect(data()).toEqual({ lessonsCompleted: 6 });
    expect(prisma.notification.create).not.toHaveBeenCalled();
  });

  it("edge: only the current level's completions are read", async () => {
    setup(six, []);
    await refreshLessonProgress(P);
    expect((prisma.ageLessonCompletion.findMany as Mock).mock.calls[0][0].where.lesson).toEqual({ assessmentAgeId: "age-9" });
  });
});

// @featuretrace:tutoring-plan — TC-5 service: plans are generated from each student's placement and centre curriculum.
// Layer: test
// Data flow: tests → generateSessionPlans → StudentAgeAssessment, AgeAssessmentLesson → SessionPlanItem (centre-scoped)
// Related: lib/tutoring/session-plan.ts
//          lib/tutoring/plan.ts
import { generateSessionPlans } from "@/lib/tutoring/session-plan";
import { carryOverInto } from "@/lib/tutoring/carry-over";

vi.mock("@/lib/tutoring/carry-over", () => ({ carryOverInto: vi.fn() }));
import type { Prisma } from "@prisma/client";

const tx = {
  studentAgeAssessment: { findMany: vi.fn() },
  ageAssessmentLesson: { findMany: vi.fn() },
  sessionPlanItem: { createMany: vi.fn() },
};
const db = tx as unknown as Prisma.TransactionClient;

beforeEach(() => {
  vi.clearAllMocks();
  tx.sessionPlanItem.createMany.mockResolvedValue({ count: 0 });
  tx.studentAgeAssessment.findMany.mockResolvedValue([
    { studentId: "s1", subject: "MATHEMATICS", currentAgeId: "age8", currentLessonNumber: 7, updatedAt: new Date(2) },
    { studentId: "s1", subject: "ENGLISH", currentAgeId: "age9", currentLessonNumber: 2, updatedAt: new Date(1) },
    { studentId: "s2", subject: "ENGLISH", currentAgeId: "age9", currentLessonNumber: 2, updatedAt: new Date(1) },
  ]);
  tx.ageAssessmentLesson.findMany.mockResolvedValue([
    { id: "plat7", assessmentAgeId: "age8", subject: "MATHEMATICS", lessonNumber: 7, centreId: null, title: "Platform maths 7", exercises: [{ id: "xp" }] },
    { id: "mine7", assessmentAgeId: "age8", subject: "MATHEMATICS", lessonNumber: 7, centreId: "c1", title: "Centre maths 7", exercises: [{ id: "xc" }] },
    { id: "eng2", assessmentAgeId: "age9", subject: "ENGLISH", lessonNumber: 2, centreId: null, title: "English 2", exercises: [] },
  ]);
});

const rows = (): Array<Record<string, unknown>> => tx.sessionPlanItem.createMany.mock.calls[0][0].data;

it("plans each student from the chosen subject's current lesson, preferring the centre's own lesson", async () => {
  const result = await generateSessionPlans(db, {
    centreId: "c1",
    lessonMinutes: 60,
    students: [
      { enrollmentId: "e1", studentId: "s1", subject: "MATHEMATICS" },
      { enrollmentId: "e2", studentId: "s2", subject: null },
    ],
  });
  const e1 = rows().filter((r) => r.enrollmentId === "e1");
  const e2 = rows().filter((r) => r.enrollmentId === "e2");
  expect(e1.every((r) => r.ageLessonId === "mine7" && r.centreId === "c1")).toBe(true);
  expect(e1.find((r) => r.kind === "COMPUTER")?.exerciseId).toBe("xc");
  expect(e2.every((r) => r.ageLessonId === "eng2")).toBe(true); // only placement used when no subject given
  expect(result.warnings).toEqual([]);
});

it("without a subject, uses the most recently updated placement; without any, plans generic blocks", async () => {
  await generateSessionPlans(db, {
    centreId: "c1",
    lessonMinutes: 60,
    students: [
      { enrollmentId: "e1", studentId: "s1", subject: null },
      { enrollmentId: "e3", studentId: "s3", subject: null },
    ],
  });
  expect(rows().filter((r) => r.enrollmentId === "e1").every((r) => r.ageLessonId === "mine7")).toBe(true);
  expect(rows().filter((r) => r.enrollmentId === "e3").every((r) => r.ageLessonId === null)).toBe(true);
});

it("only reads curriculum visible to the centre", async () => {
  await generateSessionPlans(db, { centreId: "c1", lessonMinutes: 60, students: [{ enrollmentId: "e1", studentId: "s1", subject: null }] });
  expect(JSON.stringify(tx.ageAssessmentLesson.findMany.mock.calls[0][0].where)).toContain('"centreId":"c1"');
  expect(JSON.stringify(tx.studentAgeAssessment.findMany.mock.calls[0][0].where)).toContain('"centreId":"c1"');
});

it("warns when the group is too large for individual tutor time", async () => {
  const students = Array.from({ length: 13 }, (_, n) => ({ enrollmentId: `e${n}`, studentId: `x${n}`, subject: null }));
  const result = await generateSessionPlans(db, { centreId: "c1", lessonMinutes: 60, students });
  expect(result.warnings).toEqual(["TUTOR_TIME_SHORT"]);
});

it("WF-3d: each student's waiting Continue work is carried into the new plan, after it is created", async () => {
  await generateSessionPlans(db, { centreId: "c1", lessonMinutes: 60, students: [{ enrollmentId: "e1", studentId: "s1", subject: null }] });
  expect(carryOverInto).toHaveBeenCalledWith(db, { centreId: "c1", studentId: "s1", enrollmentId: "e1" });
  expect((carryOverInto as unknown as { mock: { invocationCallOrder: number[] } }).mock.invocationCallOrder[0]).toBeGreaterThan(
    tx.sessionPlanItem.createMany.mock.invocationCallOrder[0],
  );
});

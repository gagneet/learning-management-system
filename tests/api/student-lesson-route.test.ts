// @featuretrace:lesson-plans — LP-3: who reaches a student lesson, what its payload holds, and what is recorded on the plan item.
// Layer: test
// Data flow: tests → GET/POST /api/v1/student-lessons/[lessonId] · loadStudentLesson (centre-scoped)
// Related: app/api/v1/student-lessons/[lessonId]/route.ts
//          lib/curriculum/student-lesson-db.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordWork } from "@/lib/tutoring/work-record";
import { GET, POST } from "@/app/api/v1/student-lessons/[lessonId]/route";
import { PLAN } from "./lesson-plan.fixture";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/tutoring/work-record", () => ({ recordWork: vi.fn().mockResolvedValue({ recorded: true }) }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    ageAssessmentLesson: { findFirst: vi.fn(), findMany: vi.fn() },
    sessionPlanItem: { findFirst: vi.fn() },
    studentAgeAssessment: { findFirst: vi.fn() },
    exercise: { findFirst: vi.fn() },
  },
}));
vi.mock("@/lib/curriculum/plans", () => ({ PLATFORM_PLANS: {} }));

const m = <T,>(fn: T) => fn as unknown as Mock;
const as = (role: string, centerId: string | null = "cA") => m(auth).mockResolvedValue({ user: { id: "s1", name: "Sam", role, centerId } });
const ctx = (lessonId = "L1") => ({ params: Promise.resolve({ lessonId }) });
const get = (query = "") => GET(new NextRequest(`http://localhost/api/v1/student-lessons/L1${query}`), ctx());
const post = (body: object) =>
  POST(new NextRequest("http://localhost/api/v1/student-lessons/L1", { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }), ctx());

const lesson = (centreId: string | null = "cA", plan = true) => ({
  id: "L1",
  title: "Add within 20",
  assessmentAgeId: "age6",
  subject: "MATHEMATICS",
  lessonNumber: 3,
  centreId,
  estimatedMinutes: 30,
  contentData: plan ? { lessonPlan: PLAN } : null,
  skillStep: { code: "MA-ADD-1A", isActive: true },
});
const item = (over: { endedAt?: Date | null; status?: string } = {}) => ({
  id: "i1",
  enrollmentId: "e1",
  enrollment: { endedAt: over.endedAt ?? null, sessionId: "sess1", session: { status: over.status ?? "LIVE" } },
});

beforeEach(() => {
  vi.clearAllMocks();
  as("STUDENT");
  m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(lesson());
  m(prisma.ageAssessmentLesson.findMany).mockResolvedValue([]);
  m(prisma.sessionPlanItem.findFirst).mockResolvedValue(null);
  m(prisma.studentAgeAssessment.findFirst).mockResolvedValue({ id: "pl1" });
  m(prisma.exercise.findFirst).mockResolvedValue({ id: "qc1" });
});

describe("GET /api/v1/student-lessons/[lessonId]", () => {
  it("401 without a session; 403 for anyone but a student", async () => {
    m(auth).mockResolvedValue(null);
    expect((await get()).status).toBe(401);
    for (const role of ["PARENT", "TEACHER"]) {
      as(role);
      expect((await get()).status).toBe(403);
    }
  });

  it("negative: a student not placed at that level (and with no plan item for it) gets 404", async () => {
    m(prisma.studentAgeAssessment.findFirst).mockResolvedValue(null);
    expect((await get()).status).toBe(404);
    const where = m(prisma.studentAgeAssessment.findFirst).mock.calls[0][0].where;
    expect(where).toMatchObject({ studentId: "s1", centreId: "cA", subject: "MATHEMATICS", currentAgeId: "age6" });
  });

  it("negative: another centre's lesson is 404", async () => {
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(lesson("cB"));
    expect((await get()).status).toBe(404);
  });

  it("negative: the payload has no support and no practice answers; worked answers only when revealed", async () => {
    const body = await (await get()).json();
    const text = JSON.stringify(body);
    expect(text).not.toContain(PLAN.support!);
    expect(text).not.toContain('"answer":"7 (3 + 4 = 7)"');
    expect(text).not.toContain("13 (8 + 5 = 13)");
    expect(body.plan.objective).toBe(PLAN.objective);

    const shown = JSON.stringify(await (await get("?revealed=1")).json());
    expect(shown).toContain("13 (8 + 5 = 13)");
    expect(shown).not.toContain(PLAN.support!);
    expect(shown).not.toContain('"answer":"7 (3 + 4 = 7)"');
  });

  it("LP-5: the centre's copy replaces the platform lesson for its students (its plan, its own Quick Check)", async () => {
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(lesson(null, false));
    const copy = { ...lesson("cA", false), id: "cA-1", skillStep: null, contentData: { lessonPlan: { ...PLAN, objective: "I can add the Centre A way." } } };
    m(prisma.ageAssessmentLesson.findMany).mockResolvedValue([lesson(null, false), copy]);
    const body = await (await get()).json();
    expect(body).toMatchObject({ lessonId: "cA-1", plan: { objective: "I can add the Centre A way." } });
    expect(JSON.stringify(body)).not.toContain(PLAN.support!);
    expect(m(prisma.exercise.findFirst).mock.calls[0][0].where).toMatchObject({ ageLessonId: "cA-1", isActive: true });
  });

  it("positive: a lesson on the student's own plan item opens even when it is not their level", async () => {
    m(prisma.studentAgeAssessment.findFirst).mockResolvedValue(null);
    m(prisma.sessionPlanItem.findFirst).mockResolvedValue(item());
    const res = await get("?item=i1");
    expect(res.status).toBe(200);
    const where = m(prisma.sessionPlanItem.findFirst).mock.calls[0][0].where;
    expect(where).toMatchObject({ id: "i1", ageLessonId: "L1", centreId: "cA", enrollment: { studentId: "s1" } });
  });

  it("edge: a lesson with no plan answers 404 'no lesson'", async () => {
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(lesson("cA", false));
    expect((await get()).status).toBe(404);
  });
});

describe("POST /api/v1/student-lessons/[lessonId]", () => {
  it("Try one: a wrong first try gets a hint and no answer, and nothing is recorded", async () => {
    m(prisma.sessionPlanItem.findFirst).mockResolvedValue(item());
    const body = await (await post({ event: "TRY", answer: "8", wrongSoFar: 0, planItemId: "i1" })).json();
    expect(body).toMatchObject({ correct: false, hint: true, shown: null });
    expect(recordWork).not.toHaveBeenCalled();
  });

  it("Try one: finishing it is noted on the plan item, once", async () => {
    m(prisma.sessionPlanItem.findFirst).mockResolvedValue(item());
    const body = await (await post({ event: "TRY", answer: "7", wrongSoFar: 0, planItemId: "i1" })).json();
    expect(body).toMatchObject({ correct: true, recorded: true });
    expect(recordWork).toHaveBeenCalledWith(prisma, expect.objectContaining({ enrollmentId: "e1", type: "LESSON_TRY_DONE", activityId: "i1", clientEventId: "lesson-try:i1" }));
  });

  it("opening from the plan item is noted once", async () => {
    m(prisma.sessionPlanItem.findFirst).mockResolvedValue(item());
    expect((await post({ event: "OPENED", planItemId: "i1" })).status).toBe(200);
    expect(recordWork).toHaveBeenCalledWith(prisma, expect.objectContaining({ type: "LESSON_OPENED", activityId: "i1", clientEventId: "lesson-open:i1" }));
  });

  it("edge: ended for the student → can still check Try one, but nothing is recorded", async () => {
    m(prisma.sessionPlanItem.findFirst).mockResolvedValue(item({ endedAt: new Date() }));
    const opened = await post({ event: "OPENED", planItemId: "i1" });
    expect(opened.status).toBe(409);
    const tried = await (await post({ event: "TRY", answer: "7", wrongSoFar: 0, planItemId: "i1" })).json();
    expect(tried).toMatchObject({ correct: true, recorded: false });
    expect(recordWork).not.toHaveBeenCalled();
  });

  it("rejects a blank answer, an unknown event and centreId in the body", async () => {
    expect((await post({ event: "TRY", answer: "  ", wrongSoFar: 0 })).status).toBe(400);
    expect((await post({ event: "NOPE" })).status).toBe(400);
    expect((await post({ event: "OPENED", planItemId: "i1", centreId: "cB" })).status).toBe(403);
  });
});

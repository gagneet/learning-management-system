// @featuretrace:lesson-plans — LP-5: Copy to my centre, Edit plan, Use the platform version (who may, what is written, what is audited).
// Layer: test
// Data flow: tests → POST/DELETE /api/v1/lessons/[lessonId]/centre-copy · PUT /api/v1/lessons/[lessonId]/plan · centre-lessons-db (centre-scoped)
// Related: lib/curriculum/centre-lessons-db.ts
import type { Mock } from "vitest";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate, auditDelete, auditUpdate } from "@/lib/audit";
import { POST as copy, DELETE as revert } from "@/app/api/v1/lessons/[lessonId]/centre-copy/route";
import { PUT as save } from "@/app/api/v1/lessons/[lessonId]/plan/route";
import { copiedFromOf, planHash, platformChanged } from "@/lib/curriculum/centre-lessons";
import { lessonPlanOf, type LessonPlan } from "@/lib/curriculum/lesson-plan";
import { PLAN } from "./lesson-plan.fixture";

const { platformPlans } = vi.hoisted(() => ({ platformPlans: {} as Record<string, LessonPlan> }));
vi.mock("@/lib/curriculum/plans", () => ({ PLATFORM_PLANS: platformPlans }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn(), auditDelete: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const prisma = {
    ageAssessmentLesson: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
    exercise: { create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    sessionPlanItem: { findMany: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(),
  };
  prisma.$transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn(prisma));
  return { prisma };
});

const m = <T,>(fn: T) => fn as unknown as Mock;
const as = (role: string, centerId: string | null = "cA") => m(auth).mockResolvedValue({ user: { id: "u1", name: role, role, centerId } });
const ctx = (lessonId: string) => ({ params: Promise.resolve({ lessonId }) });
const req = (method: string, body?: unknown) =>
  new Request("http://localhost/api/v1/lessons/x", { method, ...(body !== undefined && { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }) });

const QC = { id: "qc1", sequenceOrder: 1, exerciseType: "QUIZ", title: "Quick Check", instructions: null, questions: [{ question: "3 + 4 = ?", answer: "7" }], expectedAnswers: null, maxScore: 4, timeLimit: null, isAutoGradable: true, difficulty: null };
const platform = {
  id: "p1",
  title: "Add within 20",
  assessmentAgeId: "age6",
  subject: "MATHEMATICS",
  lessonNumber: 3,
  centreId: null,
  estimatedMinutes: 30,
  contentData: { videos: ["v1"] },
  skillStep: { code: "MA-ADD-1A", isActive: true },
  description: null,
  learningObjectives: null,
  difficultyScore: 40,
  curriculumCode: "AC9M1N04",
  strandArea: "Number",
  exercises: [QC],
};
const own = (over: Record<string, unknown> = {}) => ({
  id: "cA-1",
  title: "Add within 20",
  estimatedMinutes: 30,
  contentData: { lessonPlan: PLAN },
  assessmentAgeId: "age6",
  subject: "MATHEMATICS",
  lessonNumber: 3,
  exercises: [{ id: "qcA", questions: [{ question: "3 + 4 = ?", answer: "7" }] }],
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  for (const k of Object.keys(platformPlans)) delete platformPlans[k];
  platformPlans["MA-ADD-1A"] = PLAN;
  m(prisma.ageAssessmentLesson.create).mockResolvedValue({ id: "cA-1" });
  m(prisma.ageAssessmentLesson.update).mockResolvedValue({ id: "cA-1" });
  m(prisma.exercise.create).mockResolvedValue({ id: "qcA" });
  m(prisma.sessionPlanItem.findMany).mockResolvedValue([]);
});

describe("POST /api/v1/lessons/[lessonId]/centre-copy", () => {
  it("401 without a session", async () => {
    m(auth).mockResolvedValue(null);
    expect((await copy(req("POST"), ctx("p1"))).status).toBe(401);
  });

  it.each(["TEACHER", "ASSESSOR", "STUDENT", "PARENT", "FINANCE_ADMIN"])("negative: %s cannot copy (leaders edit, tutors suggest)", async (role) => {
    as(role);
    expect((await copy(req("POST"), ctx("p1"))).status).toBe(403);
    expect(prisma.ageAssessmentLesson.findFirst).not.toHaveBeenCalled();
  });

  it("negative: a leader with no centre cannot copy", async () => {
    as("CENTER_ADMIN", null);
    expect((await copy(req("POST"), ctx("p1"))).status).toBe(403);
  });

  it("negative: only an active platform lesson can be copied (another centre's lesson is 404)", async () => {
    as("CENTER_SUPERVISOR");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(null);
    expect((await copy(req("POST"), ctx("cB-1"))).status).toBe(404);
    expect(m(prisma.ageAssessmentLesson.findFirst).mock.calls[0][0].where).toEqual({ id: "cB-1", centreId: null, isActive: true });
  });

  it("negative: a second copy is refused with the copy's id", async () => {
    as("CENTER_ADMIN");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(platform).mockResolvedValueOnce({ id: "cA-1", isActive: true });
    const res = await copy(req("POST"), ctx("p1"));
    expect(res.status).toBe(409);
    expect((await res.json()).lessonId).toBe("cA-1");
  });

  it("positive: copies plan, fields and Quick Check to the session's centre, ignores a centreId in the body, and audits", async () => {
    as("CENTER_SUPERVISOR", "cA");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(platform).mockResolvedValueOnce(null);
    const res = await copy(new Request("http://localhost/x", { method: "POST", body: JSON.stringify({ centreId: "cB" }) }), ctx("p1"));
    expect(res.status).toBe(201);
    const data = m(prisma.ageAssessmentLesson.create).mock.calls[0][0].data;
    expect(data).toMatchObject({ centreId: "cA", assessmentAgeId: "age6", subject: "MATHEMATICS", lessonNumber: 3, title: "Add within 20", curriculumCode: "AC9M1N04", isActive: true });
    expect(data.contentData.lessonPlan).toEqual(PLAN);
    expect(data.contentData.videos).toEqual(["v1"]);
    expect(copiedFromOf(data.contentData)).toMatchObject({ lessonId: "p1", planHash: planHash(PLAN) });
    expect(data.skillStepId).toBeUndefined(); // the step stays the platform lesson's
    const ex = m(prisma.exercise.create).mock.calls[0][0].data;
    expect(ex).toMatchObject({ ageLessonId: "cA-1", questions: QC.questions, maxScore: 4 });
    expect(ex.id).toBeUndefined();
    expect(auditCreate).toHaveBeenCalledWith("u1", "CENTER_SUPERVISOR", "CENTER_SUPERVISOR", "AgeAssessmentLesson", "cA-1", expect.objectContaining({ copiedFrom: "p1", centreId: "cA" }), "cA", undefined);
  });

  it("positive: upcoming plan items for the platform lesson now teach the copy (its Quick Check)", async () => {
    as("CENTER_ADMIN");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(platform).mockResolvedValueOnce(null);
    m(prisma.sessionPlanItem.findMany).mockResolvedValue([{ id: "i1", exerciseId: "qc1" }, { id: "i2", exerciseId: null }]);
    await copy(req("POST"), ctx("p1"));
    expect(m(prisma.sessionPlanItem.findMany).mock.calls[0][0].where).toMatchObject({ centreId: "cA", ageLessonId: "p1", status: "TODO", enrollment: { session: { status: "SCHEDULED" } } });
    expect(prisma.sessionPlanItem.update).toHaveBeenCalledWith({ where: { id: "i1" }, data: { ageLessonId: "cA-1", exerciseId: "qcA" } });
    expect(prisma.sessionPlanItem.update).toHaveBeenCalledWith({ where: { id: "i2" }, data: { ageLessonId: "cA-1" } });
  });

  it("edge: a copy reverted earlier is brought back with fresh content", async () => {
    as("CENTER_ADMIN");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(platform).mockResolvedValueOnce({ id: "cA-1", isActive: false });
    expect((await copy(req("POST"), ctx("p1"))).status).toBe(201);
    expect(prisma.ageAssessmentLesson.create).not.toHaveBeenCalled();
    expect(m(prisma.ageAssessmentLesson.update).mock.calls[0][0]).toMatchObject({ where: { id: "cA-1" }, data: { isActive: true } });
    expect(prisma.exercise.updateMany).toHaveBeenCalledWith({ where: { ageLessonId: "cA-1" }, data: { isActive: false } });
    expect(m(prisma.exercise.updateMany).mock.invocationCallOrder[0]).toBeLessThan(m(prisma.exercise.create).mock.invocationCallOrder[0]);
  });

  it("edge: the platform plan changes after the copy: the copy keeps its plan and is flagged as behind", async () => {
    as("CENTER_ADMIN");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(platform).mockResolvedValueOnce(null);
    await copy(req("POST"), ctx("p1"));
    const stored = m(prisma.ageAssessmentLesson.create).mock.calls[0][0].data.contentData;
    const changed = { ...PLAN, objective: "I can add using a number line." };
    platformPlans["MA-ADD-1A"] = changed;
    expect(lessonPlanOf({ centreId: "cA", estimatedMinutes: 30, contentData: stored, skillStep: null })?.objective).toBe(PLAN.objective);
    expect(platformChanged(stored, lessonPlanOf(platform))).toBe(true);
    expect(platformChanged(stored, PLAN)).toBe(false);
  });
});

describe("PUT /api/v1/lessons/[lessonId]/plan", () => {
  const body = { title: "Add within 20 (Centre A)", plan: { ...PLAN, objective: "I can add the Centre A way." }, quickCheck: ["What is 3 + 4?"] };

  it("negative: a tutor cannot edit directly", async () => {
    as("TEACHER");
    expect((await save(req("PUT", body), ctx("cA-1"))).status).toBe(403);
  });

  it("negative: a centre admin cannot edit another centre's copy or the platform lesson (only own active rows are read)", async () => {
    as("CENTER_ADMIN", "cA");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(null);
    expect((await save(req("PUT", body), ctx("cB-1"))).status).toBe(404);
    expect(m(prisma.ageAssessmentLesson.findFirst).mock.calls[0][0].where).toEqual({ id: "cB-1", centreId: "cA", isActive: true });
    expect(prisma.ageAssessmentLesson.update).not.toHaveBeenCalled();
  });

  it("negative: an invalid plan is refused with every field error", async () => {
    as("CENTER_SUPERVISOR");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(own());
    const res = await save(req("PUT", { title: "", plan: { ...PLAN, objective: "", teach: { explain: "x", workedExamples: [] } } }), ctx("cA-1"));
    expect(res.status).toBe(400);
    const { errors } = await res.json();
    expect(errors).toEqual(expect.arrayContaining(["title is required", "objective is required", "teach.workedExamples needs 1 to 4 entries"]));
    expect(prisma.ageAssessmentLesson.update).not.toHaveBeenCalled();
  });

  it("negative: Quick Check wording with the wrong number of questions is refused", async () => {
    as("CENTER_SUPERVISOR");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(own());
    const res = await save(req("PUT", { ...body, quickCheck: ["a", "b"] }), ctx("cA-1"));
    expect(res.status).toBe(400);
    expect((await res.json()).errors).toEqual(["quickCheck needs 1 entries, one per question"]);
  });

  it("positive: saves the plan (other contentData kept), rewords the Quick Check and audits before/after", async () => {
    as("CENTER_SUPERVISOR", "cA");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(own({ contentData: { lessonPlan: PLAN, copiedFrom: { lessonId: "p1", planHash: "h" } } }));
    const res = await save(req("PUT", { ...body, centreId: "cB" }), ctx("cA-1"));
    expect(res.status).toBe(200);
    const upd = m(prisma.ageAssessmentLesson.update).mock.calls[0][0];
    expect(upd.where).toEqual({ id: "cA-1" });
    expect(upd.data.title).toBe(body.title);
    expect(upd.data.contentData.lessonPlan.objective).toBe("I can add the Centre A way.");
    expect(upd.data.contentData.copiedFrom).toEqual({ lessonId: "p1", planHash: "h" });
    expect(prisma.exercise.update).toHaveBeenCalledWith({ where: { id: "qcA" }, data: { questions: [{ question: "What is 3 + 4?", answer: "7" }] } });
    expect(auditUpdate).toHaveBeenCalledWith(
      "u1", "CENTER_SUPERVISOR", "CENTER_SUPERVISOR", "AgeAssessmentLesson", "cA-1",
      { title: "Add within 20", planHash: planHash(PLAN) },
      expect.objectContaining({ action: "EDIT_PLAN", title: body.title, planHash: planHash(body.plan), quickCheckReworded: true }),
      "cA", undefined,
    );
  });
});

describe("DELETE /api/v1/lessons/[lessonId]/centre-copy (Use the platform version)", () => {
  it("negative: a tutor cannot revert", async () => {
    as("TEACHER");
    expect((await revert(req("DELETE"), ctx("cA-1"))).status).toBe(403);
  });

  it("negative: another centre's copy is 404", async () => {
    as("CENTER_ADMIN", "cA");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(null);
    expect((await revert(req("DELETE"), ctx("cB-1"))).status).toBe(404);
    expect(m(prisma.ageAssessmentLesson.findFirst).mock.calls[0][0].where).toEqual({ id: "cB-1", centreId: "cA", isActive: true });
  });

  it("positive: switches the copy and its exercises off (records kept), re-points upcoming work, audits", async () => {
    as("CENTER_ADMIN", "cA");
    m(prisma.ageAssessmentLesson.findFirst)
      .mockResolvedValueOnce({ id: "cA-1", assessmentAgeId: "age6", subject: "MATHEMATICS", lessonNumber: 3, exercises: [{ id: "qcA" }] })
      .mockResolvedValueOnce({ id: "p1", exercises: [{ id: "qc1" }] });
    m(prisma.sessionPlanItem.findMany).mockResolvedValue([{ id: "i1", exerciseId: "qcA" }]);
    const res = await revert(req("DELETE"), ctx("cA-1"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ platformId: "p1" });
    expect(prisma.ageAssessmentLesson.update).toHaveBeenCalledWith({ where: { id: "cA-1" }, data: { isActive: false } });
    expect(prisma.exercise.updateMany).toHaveBeenCalledWith({ where: { ageLessonId: "cA-1" }, data: { isActive: false } });
    expect(prisma.sessionPlanItem.update).toHaveBeenCalledWith({ where: { id: "i1" }, data: { ageLessonId: "p1", exerciseId: "qc1" } });
    expect(auditDelete).toHaveBeenCalledWith("u1", "CENTER_ADMIN", "CENTER_ADMIN", "AgeAssessmentLesson", "cA-1", expect.objectContaining({ platformId: "p1" }), "cA", undefined);
  });
});

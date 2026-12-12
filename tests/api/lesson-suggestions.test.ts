// @featuretrace:lesson-plans — LP-5c: a tutor suggests a change to a lesson; a leader accepts (written to the centre copy) or declines.
// Layer: test
// Data flow: tests → POST /api/v1/lessons/[lessonId]/suggestions · POST /api/governance/approvals/[id]/approve|reject (LESSON_SUGGESTION) (centre-scoped)
// Related: lib/curriculum/lesson-suggestions.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditApprove, auditCreate, auditReject, auditUpdate } from "@/lib/audit";
import { copyLessonToCentre, saveCentreLesson } from "@/lib/curriculum/centre-lessons-db";
import { POST as suggest } from "@/app/api/v1/lessons/[lessonId]/suggestions/route";
import { POST as approve } from "@/app/api/governance/approvals/[id]/approve/route";
import { POST as reject } from "@/app/api/governance/approvals/[id]/reject/route";
import { PLAN } from "./lesson-plan.fixture";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/curriculum/plans", () => ({ PLATFORM_PLANS: {} }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn(), auditApprove: vi.fn(), auditReject: vi.fn() }));
vi.mock("@/lib/notifications-db", () => ({ notify: vi.fn(), notifyAll: vi.fn(), settleNotifications: vi.fn(async () => 0) }));
vi.mock("@/lib/curriculum/centre-lessons-db", () => ({ copyLessonToCentre: vi.fn(), saveCentreLesson: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const p = {
    ageAssessmentLesson: { findFirst: vi.fn() },
    approvalRequest: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn(), count: vi.fn(async () => 0) },
    user: { findMany: vi.fn(async () => []) },
    refund: { updateMany: vi.fn() },
    $transaction: vi.fn(),
  };
  p.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(p));
  return { prisma: p };
});

const m = <T,>(fn: T) => fn as unknown as Mock;
const as = (role: string, id = "u1", centerId: string | null = "cA") => m(auth).mockResolvedValue({ user: { id, name: role, email: `${id}@x`, role, centerId } });
const req = (body: unknown) => new NextRequest("http://localhost/api", { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });
const ctx = (lessonId: string) => ({ params: Promise.resolve({ lessonId }) });
const idCtx = (id: string) => ({ params: Promise.resolve({ id }) });

const platform = { id: "p1", title: "Add within 20", centreId: null, estimatedMinutes: 30, assessmentAgeId: "age6", subject: "MATHEMATICS", lessonNumber: 3, exercises: [{ questions: [{ question: "3 + 4 = ?", answer: "7" }] }] };
const body = { title: "Add within 20", plan: { ...PLAN, objective: "I can add by making ten." }, quickCheck: ["What is 3 + 4?"], note: "Making ten works better for my Year 1s." };
const approval = (over: Record<string, unknown> = {}) => ({
  id: "ap1", type: "LESSON_SUGGESTION", status: "PENDING", requestedById: "tutor1", centreId: "cA", resourceType: "AgeAssessmentLesson", resourceId: "p1",
  metadata: { lessonTitle: "Add within 20", title: body.title, plan: body.plan, quickCheck: body.quickCheck, note: body.note },
  expiresAt: new Date(Date.now() + 86_400_000), ...over,
});
const saved = { status: 200, before: { title: "Add within 20", planHash: "a" }, after: { title: "Add within 20", planHash: "b", quickCheckReworded: true } };

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(null);
  m(prisma.approvalRequest.create).mockResolvedValue({ id: "ap1" });
  m(prisma.approvalRequest.updateMany).mockResolvedValue({ count: 1 });
  m(saveCentreLesson).mockResolvedValue(saved);
  m(copyLessonToCentre).mockResolvedValue({ status: 201, lessonId: "cA-1", title: "Add within 20" });
});

describe("POST /api/v1/lessons/[lessonId]/suggestions", () => {
  it.each(["CENTER_SUPERVISOR", "CENTER_ADMIN", "STUDENT", "PARENT"])("negative: %s cannot suggest (leaders edit directly)", async (role) => {
    as(role);
    expect((await suggest(req(body), ctx("p1"))).status).toBe(403);
    expect(prisma.approvalRequest.create).not.toHaveBeenCalled();
  });

  it("negative: another centre's lesson is not found (only platform or own-centre active rows are read)", async () => {
    as("TEACHER");
    expect((await suggest(req(body), ctx("cB-1"))).status).toBe(404);
    expect(m(prisma.ageAssessmentLesson.findFirst).mock.calls[0][0].where).toEqual({ id: "cB-1", isActive: true, OR: [{ centreId: null }, { centreId: "cA" }] });
  });

  it("negative: an invalid plan or an over-long note is refused with every error", async () => {
    as("TEACHER");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(platform);
    const res = await suggest(req({ ...body, plan: { ...PLAN, objective: "" }, note: "x".repeat(501) }), ctx("p1"));
    expect(res.status).toBe(400);
    expect((await res.json()).errors).toEqual(["objective is required", "note is longer than 500 characters"]);
    expect(prisma.approvalRequest.create).not.toHaveBeenCalled();
  });

  it("positive: files a LESSON_SUGGESTION for the session's centre (a centreId in the body is ignored) and audits it", async () => {
    as("TEACHER", "tutor1", "cA");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(platform);
    const res = await suggest(req({ ...body, centreId: "cB" }), ctx("p1"));
    expect(res.status).toBe(201);
    const data = m(prisma.approvalRequest.create).mock.calls[0][0].data;
    expect(data).toMatchObject({ type: "LESSON_SUGGESTION", centreId: "cA", requestedById: "tutor1", resourceType: "AgeAssessmentLesson", resourceId: "p1" });
    expect(data.metadata).toMatchObject({ lessonTitle: "Add within 20", title: body.title, quickCheck: body.quickCheck, note: body.note });
    expect(data.metadata.plan.objective).toBe("I can add by making ten.");
    expect(auditCreate).toHaveBeenCalledWith("tutor1", "TEACHER", "TEACHER", "ApprovalRequest", "ap1", expect.objectContaining({ type: "LESSON_SUGGESTION", lessonId: "p1" }), "cA", undefined);
  });
});

describe("accepting and declining a lesson suggestion", () => {
  it("positive: accept → the platform lesson is copied to the centre, the suggestion saved to the copy, both audited", async () => {
    as("CENTER_SUPERVISOR", "boss", "cA");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval());
    // prepare: the lesson, then (no copy yet); apply: the lesson again
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(platform).mockResolvedValueOnce(null).mockResolvedValueOnce(platform);
    const res = await approve(req({}), idCtx("ap1"));
    expect(res.status).toBe(200);
    expect(copyLessonToCentre).toHaveBeenCalledWith("p1", "cA");
    expect(m(saveCentreLesson).mock.calls[0][0]).toBe("cA-1");
    expect(m(saveCentreLesson).mock.calls[0][1]).toBe("cA");
    expect(m(saveCentreLesson).mock.calls[0][2]).toMatchObject({ title: body.title, quickCheck: body.quickCheck, plan: { objective: "I can add by making ten." } });
    expect(auditCreate).toHaveBeenCalledWith("boss", "CENTER_SUPERVISOR", "CENTER_SUPERVISOR", "AgeAssessmentLesson", "cA-1", expect.objectContaining({ copiedFrom: "p1", approvalId: "ap1" }), "cA", undefined);
    expect(auditUpdate).toHaveBeenCalledWith("boss", "CENTER_SUPERVISOR", "CENTER_SUPERVISOR", "AgeAssessmentLesson", "cA-1", saved.before, expect.objectContaining({ action: "ACCEPT_SUGGESTION" }), "cA", undefined);
    expect(auditApprove).toHaveBeenCalled();
  });

  it("positive: accept when the centre already has its copy → the copy is changed, no second copy", async () => {
    as("CENTER_ADMIN", "boss", "cA");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval());
    m(copyLessonToCentre).mockResolvedValue({ status: 409, lessonId: "cA-1" });
    const copy = { ...platform, id: "cA-1", centreId: "cA" };
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(platform).mockResolvedValueOnce(copy).mockResolvedValueOnce(platform);
    expect((await approve(req({}), idCtx("ap1"))).status).toBe(200);
    expect(m(saveCentreLesson).mock.calls[0][0]).toBe("cA-1");
    expect(auditCreate).not.toHaveBeenCalled();
  });

  it("edge: a suggestion that no longer fits (the Quick Check changed) is not accepted and nothing is written", async () => {
    as("CENTER_ADMIN", "boss", "cA");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval());
    const copy = { ...platform, id: "cA-1", centreId: "cA", exercises: [{ questions: [{ question: "a" }, { question: "b" }] }] };
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(platform).mockResolvedValueOnce(copy);
    const res = await approve(req({}), idCtx("ap1"));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("no longer fits");
    expect(prisma.approvalRequest.updateMany).not.toHaveBeenCalled();
    expect(saveCentreLesson).not.toHaveBeenCalled();
  });

  it("edge: the lesson goes out of use between the check and the write → the request goes back to PENDING, 409, nothing audited as accepted", async () => {
    as("CENTER_ADMIN", "boss", "cA");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval());
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValueOnce(platform).mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    const res = await approve(req({}), idCtx("ap1"));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toContain("still waiting");
    expect(m(prisma.approvalRequest.updateMany).mock.calls[1][0]).toMatchObject({ where: { id: "ap1", status: "APPROVED", approvedById: "boss" }, data: { status: "PENDING", approvedById: null } });
    expect(saveCentreLesson).not.toHaveBeenCalled();
    expect(auditApprove).not.toHaveBeenCalled();
    expect(auditUpdate).not.toHaveBeenCalled();
  });

  it("negative: a tutor cannot accept their own (or any) suggestion", async () => {
    as("TEACHER", "tutor1", "cA");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval());
    expect((await approve(req({}), idCtx("ap1"))).status).toBe(403);
    expect(saveCentreLesson).not.toHaveBeenCalled();
  });

  it("negative: a leader of another centre cannot accept it", async () => {
    as("CENTER_ADMIN", "boss", "cB");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval());
    const res = await approve(req({}), idCtx("ap1"));
    expect(res.status).toBeGreaterThanOrEqual(403);
    expect(saveCentreLesson).not.toHaveBeenCalled();
  });

  it("decline: the suggestion is rejected with a reason, the lesson is untouched, and it is audited", async () => {
    as("CENTER_SUPERVISOR", "boss", "cA");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval());
    const res = await reject(req({ comments: "We keep counting on for now." }), idCtx("ap1"));
    expect(res.status).toBe(200);
    expect(saveCentreLesson).not.toHaveBeenCalled();
    expect(copyLessonToCentre).not.toHaveBeenCalled();
    expect(auditReject).toHaveBeenCalledWith("boss", "CENTER_SUPERVISOR", "CENTER_SUPERVISOR", "ApprovalRequest", "ap1", expect.anything(), expect.objectContaining({ status: "REJECTED" }), "cA", undefined);
  });
});

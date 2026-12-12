// @featuretrace:lesson-plans — LP-15: leaders who can decide a lesson suggestion are told it arrived; the tutor is told the decision; tutors list their own.
// Layer: test
// Data flow: tests → POST suggestions · approve / reject (LESSON_SUGGESTION) → notifyAll / notify · /dashboard/tutor/suggestions (centre-scoped)
// Related: lib/curriculum/lesson-suggestions.ts, lib/notifications.ts, app/dashboard/tutor/suggestions/page.tsx
import type { Mock } from "vitest";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notify, notifyAll } from "@/lib/notifications-db";
import { createNotification } from "@/lib/notifications";
import { saveCentreLesson, copyLessonToCentre } from "@/lib/curriculum/centre-lessons-db";
import { canDecideSuggestion, SUGGESTION_DECIDERS } from "@/lib/curriculum/lesson-suggestions";
import { approvalWaitingFor } from "@/lib/approvals";
import { POST as suggest } from "@/app/api/v1/lessons/[lessonId]/suggestions/route";
import { POST as approve } from "@/app/api/governance/approvals/[id]/approve/route";
import { POST as reject } from "@/app/api/governance/approvals/[id]/reject/route";
import MySuggestionsPage from "@/app/dashboard/tutor/suggestions/page";
import { PLAN } from "./lesson-plan.fixture";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }) }));
vi.mock("@/lib/academic/route-helpers", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/academic/route-helpers")>()),
  centreTimezone: vi.fn(async () => "Australia/Sydney"),
}));
vi.mock("@/lib/curriculum/plans", () => ({ PLATFORM_PLANS: {} }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn(), auditApprove: vi.fn(), auditReject: vi.fn() }));
vi.mock("@/lib/notifications-db", () => ({ notify: vi.fn(async () => 1), notifyAll: vi.fn(async (rows: unknown[]) => rows.length), settleNotifications: vi.fn(async () => 0) }));
vi.mock("@/lib/curriculum/centre-lessons-db", () => ({ copyLessonToCentre: vi.fn(), saveCentreLesson: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const p = {
    ageAssessmentLesson: { findFirst: vi.fn() },
    approvalRequest: { create: vi.fn(), findUnique: vi.fn(), findMany: vi.fn(), updateMany: vi.fn(), count: vi.fn(async () => 0) },
    user: { findMany: vi.fn() },
    refund: { updateMany: vi.fn() },
    $transaction: vi.fn(),
  };
  p.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(p));
  return { prisma: p };
});

const m = <T,>(fn: T) => fn as unknown as Mock;
const as = (role: string, id = "u1", centerId: string | null = "cA") => m(auth).mockResolvedValue({ user: { id, name: id, email: `${id}@x`, role, centerId } });
const req = (body: unknown) => new NextRequest("http://localhost/api", { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });
const idCtx = (id: string) => ({ params: Promise.resolve({ id }) });

const platform = { id: "p1", title: "Add within 20", centreId: null, estimatedMinutes: 30, assessmentAgeId: "age6", subject: "MATHEMATICS", lessonNumber: 3, exercises: [{ questions: [{ question: "3 + 4 = ?", answer: "7" }] }] };
const body = { title: "Add within 20", plan: { ...PLAN, objective: "I can add by making ten." }, note: "Making ten works better." };
const approval = (over: Record<string, unknown> = {}) => ({
  id: "ap1", type: "LESSON_SUGGESTION", status: "PENDING", requestedById: "tutor1", centreId: "cA", resourceType: "AgeAssessmentLesson", resourceId: "p1",
  metadata: { lessonTitle: "Add within 20", title: body.title, plan: body.plan, note: body.note }, expiresAt: new Date(Date.now() + 86_400_000), ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(null);
  m(prisma.approvalRequest.create).mockResolvedValue({ id: "ap1" });
  m(prisma.approvalRequest.updateMany).mockResolvedValue({ count: 1 });
  m(prisma.user.findMany).mockResolvedValue([{ id: "sup1" }, { id: "ca1" }]);
  m(saveCentreLesson).mockResolvedValue({ status: 200, before: {}, after: {} });
  m(copyLessonToCentre).mockResolvedValue({ status: 409, lessonId: "cA-1" });
});

describe("who decides a lesson suggestion (one rule for the routes, Approvals and the arrival notice)", () => {
  it("positive: supervisors, centre admins and super admins; negative: finance admins, tutors, assessors, families", () => {
    expect([...SUGGESTION_DECIDERS].sort()).toEqual(["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"]);
    expect(canDecideSuggestion({ user: { role: "CENTER_SUPERVISOR", centerId: "cA" } }, "cB")).toBe(false);
  });

  it("negative: a finance admin can no longer accept or decline one; Approvals shows it read-only", async () => {
    as("FINANCE_ADMIN", "fin", "cA");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval());
    expect((await approve(req({}), idCtx("ap1"))).status).toBe(403);
    expect((await reject(req({ comments: "no" }), idCtx("ap1"))).status).toBe(403);
    expect(prisma.approvalRequest.updateMany).not.toHaveBeenCalled();
    expect(approvalWaitingFor({ id: "fin", role: "FINANCE_ADMIN", canApproveRefunds: true }, approval())).toBe("a supervisor or centre admin");
    expect(approvalWaitingFor({ id: "sup", role: "CENTER_SUPERVISOR", canApproveRefunds: false, canDecideSuggestions: true }, approval())).toBeNull();
  });
});

describe("a suggestion arrives", () => {
  it("positive: everyone who can decide it in the tutor's centre is told, with a link to the Approvals item", async () => {
    as("TEACHER", "tutor1", "cA");
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(platform);
    expect((await suggest(req(body), { params: Promise.resolve({ lessonId: "p1" }) })).status).toBe(201);
    const where = m(prisma.user.findMany).mock.calls[0][0].where;
    expect(where).toEqual({ centerId: "cA", role: { in: [...SUGGESTION_DECIDERS] }, deactivatedAt: null, id: { not: "tutor1" } });
    const rows = m(notifyAll).mock.calls[0][0];
    expect(rows.map((r: { userId: string }) => r.userId)).toEqual(["sup1", "ca1"]);
    expect(rows[0]).toMatchObject({ type: "LESSON_SUGGESTION_RECEIVED", link: "/dashboard/supervisor/governance/approvals?type=LESSON_SUGGESTION&id=ap1" });
    expect(rows[0].message).toBe('tutor1 suggested a change to "Add within 20".');
  });

  it("negative: nothing is sent when the suggestion is refused", async () => {
    as("TEACHER", "tutor1", "cA");
    expect((await suggest(req(body), { params: Promise.resolve({ lessonId: "cB-1" }) })).status).toBe(404);
    expect(notifyAll).not.toHaveBeenCalled();
  });
});

describe("a suggestion is decided", () => {
  it("positive: accepted → the tutor is told once, with the comment", async () => {
    as("CENTER_SUPERVISOR", "boss", "cA");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval());
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(platform);
    expect((await approve(req({ comments: "Nice idea." }), idCtx("ap1"))).status).toBe(200);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(m(notify).mock.calls[0].slice(0, 2)).toEqual(["LESSON_SUGGESTION_DECIDED", "tutor1"]);
    const n = createNotification("LESSON_SUGGESTION_DECIDED", "tutor1", m(notify).mock.calls[0][2]);
    expect(n.message).toBe('boss accepted your change to "Add within 20": Nice idea.');
    expect(n.link).toBe("/dashboard/tutor/suggestions#ap1");
  });

  it("positive: declined → the tutor is told once, with the reason", async () => {
    as("CENTER_ADMIN", "boss", "cA");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval());
    expect((await reject(req({ comments: "We keep counting on." }), idCtx("ap1"))).status).toBe(200);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(createNotification("LESSON_SUGGESTION_DECIDED", "tutor1", m(notify).mock.calls[0][2]).message).toBe('boss declined your change to "Add within 20": We keep counting on.');
  });

  it("negative: a second decision (already decided) or a failed accept tells nobody", async () => {
    as("CENTER_ADMIN", "boss", "cA");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval({ status: "REJECTED" }));
    m(prisma.approvalRequest.updateMany).mockResolvedValue({ count: 0 });
    expect((await reject(req({ comments: "again" }), idCtx("ap1"))).status).toBe(400);
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval());
    m(prisma.approvalRequest.updateMany).mockResolvedValue({ count: 1 });
    m(prisma.ageAssessmentLesson.findFirst).mockResolvedValue(platform);
    m(saveCentreLesson).mockResolvedValue({ status: 400, errors: ["plan is broken"] });
    expect((await approve(req({}), idCtx("ap1"))).status).toBe(409);
    expect(notify).not.toHaveBeenCalled();
  });

  it("negative: other kinds of request don't tell the requester through this template", async () => {
    as("CENTER_ADMIN", "boss", "cA");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval({ type: "FEE_WAIVER" }));
    expect((await reject(req({ comments: "no" }), idCtx("ap1"))).status).toBe(200);
    expect(notify).not.toHaveBeenCalled();
  });

  it("edge: the lesson was switched off before the decision → accept is refused (nobody told), decline still tells the tutor", async () => {
    as("CENTER_ADMIN", "boss", "cA");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(approval());
    const res = await approve(req({}), idCtx("ap1"));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("no longer in use");
    expect(notify).not.toHaveBeenCalled();
    expect((await reject(req({ comments: "That lesson is no longer taught." }), idCtx("ap1"))).status).toBe(200);
    expect(m(notify).mock.calls[0][1]).toBe("tutor1");
  });
});

function texts(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(texts).join("");
  if (!isValidElement(node)) return "";
  return texts((node.props as { children?: ReactNode }).children);
}

describe("My suggestions page", () => {
  it("negative: only tutors (suggesters) see it; a leader goes to Approvals", async () => {
    as("CENTER_SUPERVISOR");
    await expect(MySuggestionsPage()).rejects.toThrow("REDIRECT /dashboard/supervisor/governance/approvals?type=LESSON_SUGGESTION");
    as("STUDENT");
    await expect(MySuggestionsPage()).rejects.toThrow("REDIRECT /dashboard");
  });

  it("positive: lists the tutor's own suggestions in their centre, with status and reason", async () => {
    as("TEACHER", "tutor1", "cA");
    m(prisma.approvalRequest.findMany).mockResolvedValue([
      { ...approval({ status: "REJECTED", approvedByName: "Boss", approvedAt: new Date("2026-12-10T01:00:00Z"), comment: "Not now." }), createdAt: new Date("2026-12-09T01:00:00Z") },
    ]);
    const page = (await MySuggestionsPage()) as ReactElement;
    expect(m(prisma.approvalRequest.findMany).mock.calls[0][0].where).toEqual({ type: "LESSON_SUGGESTION", requestedById: "tutor1", centreId: "cA" });
    const t = texts(page);
    expect(t).toContain("Add within 20");
    expect(t).toContain("Declined by Boss");
    expect(t).toContain("Not now.");
  });
});

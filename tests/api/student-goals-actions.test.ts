// @featuretrace:student-pages — R2-7: a student finishes, undoes, edits and removes their own goals; dates from today on.
// Layer: test
// Data flow: tests → goalFields (pure) · POST / PATCH / DELETE /api/v1/student-goals (centre-scoped)
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { awardXP } from "@/lib/gamification-utils";
import { goalFields } from "@/lib/student-pages";
import { POST } from "@/app/api/v1/student-goals/route";
import { PATCH, DELETE } from "@/app/api/v1/student-goals/[id]/route";

// AUD-logic-3: the tutor read guard has its own tests (tutor-student-scope.test.ts); here the centre switch is off.
vi.mock("@/lib/tutor-student-access", async (orig) => ({
  ...(await orig<object>()),
  // A student reads only themselves; staff are in the centre (switch off).
  canReadStudent: vi.fn(async (u: { role: string; id: string }, studentId: string) => u.role !== "STUDENT" || u.id === studentId),
  studentReadWhere: vi.fn(async (u: { centerId: string }) => ({ role: "STUDENT", centerId: u.centerId })),
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn(), auditDelete: vi.fn() }));
vi.mock("@/lib/gamification-utils", () => ({ awardXP: vi.fn() }));
vi.mock("@/lib/academic/route-helpers", async (orig) => ({ ...(await orig<object>()), centreTimezone: vi.fn(async () => "Australia/Sydney") }));
vi.mock("@/lib/prisma", () => {
  const studentGoal = { create: vi.fn(), findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn(), delete: vi.fn() };
  const p = { user: { findUnique: vi.fn() }, studentGoal, $transaction: vi.fn() };
  p.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(p));
  return { prisma: p };
});

const m = <T>(fn: T) => fn as unknown as Mock;
const NOW = new Date("2026-12-08T13:30:00Z"); // 00:30 on 9 Dec in Sydney
const yearsAgo = (n: number) => new Date(Date.UTC(2026 - n, 0, 1));
const as = (role: string, id: string) => m(auth).mockResolvedValue({ user: { id, name: role, role, centerId: "c1" } });
const goal = (over: Record<string, unknown> = {}) =>
  m(prisma.studentGoal.findUnique).mockResolvedValue({
    id: "g1", studentId: "s1", goalText: "Finish lesson 6", category: "ACADEMIC", targetDate: null, isAchieved: false, achievedAt: null,
    student: { centerId: "c1", dateOfBirth: yearsAgo(15) }, ...over,
  });
const req = (method: string, body?: unknown, url = "http://localhost/api/v1/student-goals/g1") =>
  new NextRequest(url, { method, body: body === undefined ? undefined : JSON.stringify(body) });
const ctx = { params: Promise.resolve({ id: "g1" }) };
const patch = (body: unknown) => PATCH(req("PATCH", body), ctx);

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  m(prisma.studentGoal.update).mockImplementation(async ({ data }: { data: object }) => ({ id: "g1", goalText: "x", ...data }));
  m(prisma.studentGoal.updateMany).mockResolvedValue({ count: 1 });
  m(prisma.studentGoal.create).mockResolvedValue({ id: "g1", category: null, targetDate: null });
  m(prisma.user.findUnique).mockResolvedValue({ centerId: "c1", role: "STUDENT", dateOfBirth: yearsAgo(15) });
});
afterEach(() => vi.useRealTimers());

describe("goalFields (pure)", () => {
  const today = "2026-12-09";
  it("negative: empty text, a past date, an impossible date and an unknown kind are refused", () => {
    expect(goalFields({ goalText: "   " }, today, true)).toEqual({ error: "Write the goal first." });
    expect(goalFields({ goalText: "x", targetDate: "2026-12-08" }, today, true)).toEqual({ error: "Pick today or a later date." });
    expect(goalFields({ goalText: "x", targetDate: "2026-02-30" }, today, true)).toEqual({ error: "That date isn't valid." });
    expect(goalFields({ goalText: "x", category: "FUN" }, today, true)).toEqual({ error: "Unknown kind of goal." });
    expect(goalFields({}, today, true)).toEqual({ error: "Write the goal first." });
  });
  it("positive: today is allowed; text is trimmed; an empty date clears it on edit", () => {
    expect(goalFields({ goalText: " Read 3 books ", targetDate: today, category: "SKILL" }, today, true)).toEqual({
      data: { goalText: "Read 3 books", targetDate: new Date("2026-12-09T00:00:00Z"), category: "SKILL" },
    });
    expect(goalFields({ targetDate: "" }, today, false)).toEqual({ data: { targetDate: null } });
    expect(goalFields({}, today, false)).toEqual({ data: {} });
  });
});

describe("POST: dates from today in the centre's zone", () => {
  it("negative: yesterday (Sydney) is refused, even though it is still that day in UTC", async () => {
    as("STUDENT", "s1");
    const res = await POST(req("POST", { studentId: "s1", goalText: "Read", targetDate: "2026-12-08" }, "http://localhost/api/v1/student-goals"));
    expect(res.status).toBe(400);
    expect(prisma.studentGoal.create).not.toHaveBeenCalled();
  });
  it("edge: just after midnight, today in Sydney is accepted", async () => {
    as("STUDENT", "s1");
    const res = await POST(req("POST", { studentId: "s1", goalText: "Read", targetDate: "2026-12-09" }, "http://localhost/api/v1/student-goals"));
    expect(res.status).toBe(201);
  });
  it("negative: empty text is refused", async () => {
    as("STUDENT", "s1");
    expect((await POST(req("POST", { studentId: "s1", goalText: "  " }, "http://localhost/api/v1/student-goals"))).status).toBe(400);
  });
});

describe("PATCH: the student's own goal", () => {
  it("positive: done, then undo; ticking it yourself pays no points", async () => {
    as("STUDENT", "s1");
    goal();
    expect((await patch({ isAchieved: true })).status).toBe(200);
    expect(m(prisma.studentGoal.update).mock.calls[0][0].data).toEqual({ isAchieved: true, achievedAt: NOW });
    expect(awardXP).not.toHaveBeenCalled();
    goal({ isAchieved: true, achievedAt: NOW });
    expect((await patch({ isAchieved: false })).status).toBe(200);
    expect(m(prisma.studentGoal.update).mock.calls[1][0].data).toEqual({ isAchieved: false, achievedAt: null });
  });
  it("positive: edit the text and date", async () => {
    as("STUDENT", "s1");
    goal();
    expect((await patch({ goalText: "Finish lesson 7", targetDate: "2026-12-20" })).status).toBe(200);
    expect(m(prisma.studentGoal.update).mock.calls[0][0].data).toEqual({ goalText: "Finish lesson 7", targetDate: new Date("2026-12-20T00:00:00Z") });
  });
  it("negative: another student's goal is 404; a past date is 400", async () => {
    as("STUDENT", "s2");
    goal();
    expect((await patch({ isAchieved: true })).status).toBe(404);
    as("STUDENT", "s1");
    goal();
    expect((await patch({ targetDate: "2026-12-01" })).status).toBe(400);
    expect(prisma.studentGoal.update).not.toHaveBeenCalled();
  });
  it("edge: under 14 a student ticks a tutor-set goal but does not rewrite it", async () => {
    as("STUDENT", "s1");
    goal({ student: { centerId: "c1", dateOfBirth: yearsAgo(10) } });
    expect((await patch({ isAchieved: true })).status).toBe(200);
    expect((await patch({ goalText: "Something else" })).status).toBe(403);
  });
  it("positive: staff confirming a goal still pays its points once", async () => {
    as("TEACHER", "t1");
    goal();
    expect((await patch({ isAchieved: true })).status).toBe(200);
    expect(awardXP).toHaveBeenCalledTimes(1);
  });
});

describe("DELETE: the student's own goal", () => {
  it("positive: a 15-year-old removes their goal", async () => {
    as("STUDENT", "s1");
    goal();
    expect((await DELETE(req("DELETE"), ctx)).status).toBe(200);
    expect(prisma.studentGoal.delete).toHaveBeenCalled();
  });
  it("negative: another student's goal is 404; a 10-year-old cannot remove a tutor-set goal", async () => {
    as("STUDENT", "s2");
    goal();
    expect((await DELETE(req("DELETE"), ctx)).status).toBe(404);
    as("STUDENT", "s1");
    goal({ student: { centerId: "c1", dateOfBirth: yearsAgo(10) } });
    expect((await DELETE(req("DELETE"), ctx)).status).toBe(403);
    expect(prisma.studentGoal.delete).not.toHaveBeenCalled();
  });
});

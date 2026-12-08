// @featuretrace:tutoring-plan — TC-5 routes: session create generates plans; plan items change with role rules, work record and audit.
// Layer: test
// Data flow: tests → POST sessions/manage, PATCH plan-items/[id] → SessionPlanItem, ActivityLog, AuditLog (centre-scoped)
// Related: app/api/academic/plan-items/[id]/route.ts
//          app/api/academic/sessions/manage/route.ts
//          lib/tutoring/session-plan.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { recordWork } from "@/lib/tutoring/work-record";
import { generateSessionPlans } from "@/lib/tutoring/session-plan";
import { POST as createSession } from "@/app/api/academic/sessions/manage/route";
import { PATCH as patchItem } from "@/app/api/academic/plan-items/[id]/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));
vi.mock("@/lib/tutoring/work-record", () => ({ recordWork: vi.fn() }));
vi.mock("@/lib/tutoring/session-plan", () => ({ generateSessionPlans: vi.fn().mockResolvedValue({ warnings: [] }) }));
vi.mock("@/lib/prisma", () => {
  const client = {
    session: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn().mockResolvedValue([]) },
    user: { findUnique: vi.fn() },
    center: { findUnique: vi.fn() },
    studentSessionEnrollment: { createManyAndReturn: vi.fn() },
    sessionPlanItem: { findUnique: vi.fn(), findMany: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
    exerciseAttempt: { findFirst: vi.fn() },
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((fn: (tx: typeof client) => unknown) => fn(client));
  return { prisma: client };
});

type Model = Record<string, Mock>;
const db = prisma as unknown as Record<"session" | "user" | "center" | "studentSessionEnrollment" | "sessionPlanItem" | "exerciseAttempt", Model>;
const mockAuth = auth as unknown as Mock;
const asUser = (role: string, id: string, centerId = "c1") =>
  mockAuth.mockResolvedValue({ user: { id, role, centerId, name: "Test User" } });
const req = (url: string, method: string, body: unknown): NextRequest =>
  new NextRequest(`http://localhost${url}`, { method, body: JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => vi.clearAllMocks());

describe("POST /api/academic/sessions/manage — plans", () => {
  beforeEach(() => {
    asUser("TEACHER", "t1");
    db.user.findUnique.mockImplementation(({ where }: { where: { id: string } }) =>
      Promise.resolve(where.id === "t1" ? { id: "t1", role: "TEACHER", centerId: "c1" } : { id: where.id, role: "STUDENT", centerId: "c1" }),
    );
    db.center.findUnique.mockResolvedValue({ settings: { tutoring: { defaultGroupSize: 5, maxGroupSize: 25, lessonMinutes: 50 } } });
    db.session.create.mockResolvedValue({ id: "s1" });
    db.studentSessionEnrollment.createManyAndReturn.mockResolvedValue([
      { id: "e1", studentId: "st1" },
      { id: "e2", studentId: "st2" },
    ]);
    db.session.findUnique.mockResolvedValue({ id: "s1", title: "T", tutorId: "t1", sessionMode: "PHYSICAL", startTime: new Date(), studentEnrollments: [{}, {}] });
  });

  it("creates each student's plan in the same transaction, with the chosen subject", async () => {
    const res = await createSession(
      req("/api/academic/sessions/manage", "POST", {
        title: "Tuesday group",
        sessionMode: "PHYSICAL",
        startTime: "2026-12-08T06:00:00.000Z",
        tutorId: "t1",
        studentEnrollments: [{ studentId: "st1", subject: "MATHEMATICS" }, { studentId: "st2" }],
      }),
    );
    expect(res.status).toBe(201);
    expect(generateSessionPlans).toHaveBeenCalledWith(expect.anything(), {
      centreId: "c1",
      lessonMinutes: 50, // centre default when no endTime given
      students: [
        { enrollmentId: "e1", studentId: "st1", subject: "MATHEMATICS" },
        { enrollmentId: "e2", studentId: "st2", subject: null },
      ],
    });
    // endTime defaults to start + lesson length; provider defaults for in-centre sessions
    expect(db.session.create.mock.calls[0][0].data).toMatchObject({
      endTime: new Date("2026-12-08T06:50:00.000Z"),
      provider: "OTHER",
    });
  });

  it("reads startLocal as wall-clock time in the centre's timezone", async () => {
    db.center.findUnique.mockResolvedValue({
      timezone: "Australia/Sydney",
      settings: { tutoring: { defaultGroupSize: 5, maxGroupSize: 25, lessonMinutes: 60 } },
    });
    const res = await createSession(
      req("/api/academic/sessions/manage", "POST", { title: "T", sessionMode: "PHYSICAL", startLocal: "2026-12-08T17:00", lessonMinutes: 45 }),
    );
    expect(res.status).toBe(201);
    expect(db.session.create.mock.calls[0][0].data).toMatchObject({
      startTime: new Date("2026-12-08T06:00:00.000Z"), // AEDT = UTC+11
      endTime: new Date("2026-12-08T06:45:00.000Z"),
      tutorId: "t1", // a teacher plans their own sessions
    });
  });

  it("rejects an unknown subject", async () => {
    const res = await createSession(
      req("/api/academic/sessions/manage", "POST", {
        title: "T",
        sessionMode: "PHYSICAL",
        startTime: "2026-12-08T06:00:00.000Z",
        tutorId: "t1",
        studentEnrollments: [{ studentId: "st1", subject: "ASTROLOGY" }],
      }),
    );
    expect(res.status).toBe(400);
  });
});

describe("PATCH /api/academic/plan-items/[id]", () => {
  const item = (over: Record<string, unknown> = {}) => ({
    id: "i1",
    enrollmentId: "e1",
    centreId: "c1",
    kind: "COMPUTER",
    status: "TODO",
    order: 2,
    title: "Practice",
    plannedMinutes: 20,
    startedAt: null,
    enrollment: { studentId: "st1", session: { tutorId: "t1", status: "LIVE", centreId: "c1" } },
    ...over,
  });
  beforeEach(() => {
    db.sessionPlanItem.updateMany.mockResolvedValue({ count: 1 });
    db.sessionPlanItem.findMany.mockResolvedValue([]);
  });

  it("lets the student start their own computer work in a live session, and records it", async () => {
    asUser("STUDENT", "st1");
    db.sessionPlanItem.findUnique.mockResolvedValue(item());
    const res = await patchItem(req("/api/academic/plan-items/i1", "PATCH", { status: "IN_PROGRESS" }), ctx("i1"));
    expect(res.status).toBe(200);
    expect(db.sessionPlanItem.updateMany.mock.calls[0][0]).toMatchObject({
      where: { id: "i1", status: "TODO" },
      data: { status: "IN_PROGRESS" },
    });
    expect(recordWork).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ type: "PLAN_ACTIVITY_STARTED", activityId: "i1", enrollmentId: "e1" }));
    expect(auditUpdate).not.toHaveBeenCalled();
  });

  it("WF-3a: once the tutor has ended the session for a student, the student can't change their plan", async () => {
    asUser("STUDENT", "st1");
    db.sessionPlanItem.findUnique.mockResolvedValue(item({ enrollment: { studentId: "st1", endedAt: new Date(), session: { tutorId: "t1", status: "LIVE", centreId: "c1" } } }));
    const refused = await patchItem(req("/x", "PATCH", { status: "IN_PROGRESS" }), ctx("i1"));
    expect(refused.status).toBe(409);
    expect(((await refused.json()) as { error: string }).error).toMatch(/finished this session for you/);
    expect(db.sessionPlanItem.updateMany).not.toHaveBeenCalled();
  });

  it("WF-7: a student cannot finish computer practice without handing the exercise in; the tutor still can", async () => {
    asUser("STUDENT", "st1");
    db.sessionPlanItem.findUnique.mockResolvedValue(item({ exerciseId: "x1" }));
    // Negative: no attempt handed in for this session.
    db.exerciseAttempt.findFirst.mockResolvedValue(null);
    const refused = await patchItem(req("/x", "PATCH", { status: "DONE" }), ctx("i1"));
    expect(refused.status).toBe(409);
    expect(((await refused.json()) as { error: string }).error).toMatch(/hand it in/);
    expect(db.exerciseAttempt.findFirst.mock.calls[0][0].where).toEqual({ studentId: "st1", exerciseId: "x1", sessionEnrollmentId: "e1", status: { not: "IN_PROGRESS" } });
    expect(db.sessionPlanItem.updateMany).not.toHaveBeenCalled();
    // Positive: handed in.
    db.exerciseAttempt.findFirst.mockResolvedValue({ id: "a1" });
    expect((await patchItem(req("/x", "PATCH", { status: "DONE" }), ctx("i1"))).status).toBe(200);
    // Edge: an item with no exercise attached, and starting an item, need no attempt.
    vi.clearAllMocks();
    db.sessionPlanItem.updateMany.mockResolvedValue({ count: 1 });
    db.sessionPlanItem.findUnique.mockResolvedValue(item({ exerciseId: null }));
    expect((await patchItem(req("/x", "PATCH", { status: "DONE" }), ctx("i1"))).status).toBe(200);
    db.sessionPlanItem.findUnique.mockResolvedValue(item({ exerciseId: "x1" }));
    expect((await patchItem(req("/x", "PATCH", { status: "IN_PROGRESS" }), ctx("i1"))).status).toBe(200);
    expect(db.exerciseAttempt.findFirst).not.toHaveBeenCalled();
    // The tutor is not held to it.
    asUser("TEACHER", "t1");
    db.sessionPlanItem.findUnique.mockResolvedValue(item({ exerciseId: "x1" }));
    expect((await patchItem(req("/x", "PATCH", { status: "DONE" }), ctx("i1"))).status).toBe(200);
    expect(db.exerciseAttempt.findFirst).not.toHaveBeenCalled();
  });

  it("WF-3d: once the wrap-up of a Completed session is saved, nobody can change its plan; before it, the tutor still can", async () => {
    asUser("TEACHER", "t1");
    const done = (wrapUpAt: Date | null) => item({ status: "IN_PROGRESS", kind: "TUTOR_LED", enrollment: { studentId: "st1", wrapUpAt, session: { tutorId: "t1", status: "COMPLETED", centreId: "c1" } } });
    db.sessionPlanItem.findUnique.mockResolvedValue(done(new Date()));
    const res = await patchItem(req("/api/academic/plan-items/i1", "PATCH", { status: "DONE" }), ctx("i1"));
    expect(res.status).toBe(409);
    expect(db.sessionPlanItem.updateMany).not.toHaveBeenCalled();
    db.sessionPlanItem.findUnique.mockResolvedValue(done(null));
    expect((await patchItem(req("/api/academic/plan-items/i1", "PATCH", { status: "DONE" }), ctx("i1"))).status).toBe(200);
  });

  it("records completion when an item is marked done", async () => {
    asUser("TEACHER", "t1");
    db.sessionPlanItem.findUnique.mockResolvedValue(item({ status: "IN_PROGRESS", kind: "TUTOR_LED" }));
    const res = await patchItem(req("/api/academic/plan-items/i1", "PATCH", { status: "DONE" }), ctx("i1"));
    expect(res.status).toBe(200);
    expect(recordWork).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ type: "PLAN_ACTIVITY_COMPLETED" }));
  });

  it("refuses students on tutor-led items, other students' items, edits, and sessions that are not live", async () => {
    asUser("STUDENT", "st1");
    db.sessionPlanItem.findUnique.mockResolvedValue(item({ kind: "TUTOR_LED" }));
    expect((await patchItem(req("/x", "PATCH", { status: "DONE" }), ctx("i1"))).status).toBe(403);
    db.sessionPlanItem.findUnique.mockResolvedValue(item({ enrollment: { studentId: "other", session: { tutorId: "t1", status: "LIVE", centreId: "c1" } } }));
    expect((await patchItem(req("/x", "PATCH", { status: "DONE" }), ctx("i1"))).status).toBe(404);
    db.sessionPlanItem.findUnique.mockResolvedValue(item());
    expect((await patchItem(req("/x", "PATCH", { title: "Mine now" }), ctx("i1"))).status).toBe(403);
    db.sessionPlanItem.findUnique.mockResolvedValue(item({ enrollment: { studentId: "st1", session: { tutorId: "t1", status: "SCHEDULED", centreId: "c1" } } }));
    expect((await patchItem(req("/x", "PATCH", { status: "IN_PROGRESS" }), ctx("i1"))).status).toBe(409);
    expect(db.sessionPlanItem.updateMany).not.toHaveBeenCalled();
  });

  it("refuses a teacher who does not run the session, and other centres", async () => {
    asUser("TEACHER", "t2");
    db.sessionPlanItem.findUnique.mockResolvedValue(item());
    expect((await patchItem(req("/x", "PATCH", { status: "DONE" }), ctx("i1"))).status).toBe(404);
    asUser("CENTER_ADMIN", "a1", "c2");
    expect((await patchItem(req("/x", "PATCH", { status: "DONE" }), ctx("i1"))).status).toBe(404);
  });

  it("rejects an invalid transition and a lost race with 409", async () => {
    asUser("TEACHER", "t1");
    db.sessionPlanItem.findUnique.mockResolvedValue(item({ status: "DONE" }));
    expect((await patchItem(req("/x", "PATCH", { status: "TODO" }), ctx("i1"))).status).toBe(409);
    db.sessionPlanItem.findUnique.mockResolvedValue(item());
    db.sessionPlanItem.updateMany.mockResolvedValue({ count: 0 });
    expect((await patchItem(req("/x", "PATCH", { status: "IN_PROGRESS" }), ctx("i1"))).status).toBe(409);
  });

  it("lets the tutor edit and reorder an item, audited, and re-times the plan", async () => {
    asUser("TEACHER", "t1");
    db.sessionPlanItem.findUnique.mockResolvedValue(item());
    db.sessionPlanItem.findMany.mockResolvedValue([
      { id: "i0", order: 1, plannedMinutes: 10 },
      { id: "i1", order: 2, plannedMinutes: 20 },
      { id: "i2", order: 3, plannedMinutes: 30 },
    ]);
    const res = await patchItem(
      req("/x", "PATCH", { title: "Long division", kind: "WRITTEN", plannedMinutes: 25, move: "up" }),
      ctx("i1"),
    );
    expect(res.status).toBe(200);
    expect(db.sessionPlanItem.updateMany.mock.calls[0][0].data).toMatchObject({ title: "Long division", kind: "WRITTEN", plannedMinutes: 25 });
    // i1 moved above i0; start minutes re-computed in the new order
    const updates = db.sessionPlanItem.update.mock.calls.map((c) => c[0]);
    expect(updates).toEqual(
      expect.arrayContaining([
        { where: { id: "i1" }, data: { order: 1, startMinute: 0 } },
        { where: { id: "i0" }, data: { order: 2, startMinute: 20 } },
        { where: { id: "i2" }, data: { order: 3, startMinute: 30 } },
      ]),
    );
    expect(auditUpdate).toHaveBeenCalledWith("t1", "Test User", "TEACHER", "SessionPlanItem", "i1", expect.anything(), expect.anything(), "c1", undefined);
  });

  it("validates input", async () => {
    asUser("TEACHER", "t1");
    db.sessionPlanItem.findUnique.mockResolvedValue(item());
    expect((await patchItem(req("/x", "PATCH", { status: "FINISHED" }), ctx("i1"))).status).toBe(400);
    expect((await patchItem(req("/x", "PATCH", { plannedMinutes: 0 }), ctx("i1"))).status).toBe(400);
    expect((await patchItem(req("/x", "PATCH", { kind: "VIDEO" }), ctx("i1"))).status).toBe(400);
    expect((await patchItem(req("/x", "PATCH", { centreId: "c9", status: "DONE" }), ctx("i1"))).status).toBe(403);
  });
});

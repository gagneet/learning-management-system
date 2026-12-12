// @featuretrace:tutoring-work-record — TC-4: every piece of student work in a session lands in one append-only record.
// Layer: test
// Data flow: tests → recordWork / exercise start+submit / help request / tutor note routes → ActivityLog (centre-scoped)
// Related: lib/tutoring/work-record.ts
//          app/api/v1/exercises/[id]/start/route.ts
//          app/api/v1/exercises/[id]/submit/route.ts
//          app/api/academic/help-requests/route.ts
//          app/api/v1/tutor-notes/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { recordWork, WORK_EVENTS } from "@/lib/tutoring/work-record";
import { ENDED_FOR_STUDENT } from "@/lib/tutoring/session-end";
import { POST as startExercise } from "@/app/api/v1/exercises/[id]/start/route";
import { POST as submitExercise } from "@/app/api/v1/exercises/[id]/submit/route";
import { POST as requestHelp } from "@/app/api/academic/help-requests/route";
import { POST as createNote } from "@/app/api/v1/tutor-notes/route";
import { PATCH as patchHelp } from "@/app/api/academic/help-requests/[id]/route";
import { auditCreate, auditUpdate } from "@/lib/audit";

// AUD-logic-3: the tutor read guard has its own tests (tutor-student-scope.test.ts); here the centre switch is off.
vi.mock("@/lib/tutor-student-access", async (orig) => ({
  ...(await orig<object>()),
  canReadStudent: vi.fn(async () => true),
  studentReadWhere: vi.fn(async (u: { centerId: string }) => ({ role: "STUDENT", centerId: u.centerId })),
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/gamification-utils", () => ({ awardXP: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(), auditCreate: vi.fn(), auditUpdate: vi.fn(), auditDelete: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const m = () => ({
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    updateManyAndReturn: vi.fn(),
    count: vi.fn(),
  });
  const client = {
    studentSessionEnrollment: m(),
    activityLog: m(),
    exercise: m(),
    exerciseAttempt: m(),
    sessionPlanItem: m(),
    homeworkAssignment: m(),
    homeworkExercise: m(),
    helpRequest: m(),
    tutorNote: m(),
    user: m(),
    notification: m(),
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((fn: (tx: typeof client) => unknown) => fn(client));
  return { prisma: client };
});

type Model = Record<"findUnique" | "findFirst" | "create" | "createMany" | "updateMany" | "count", Mock>;
const db = prisma as unknown as Record<
  | "studentSessionEnrollment"
  | "activityLog"
  | "exercise"
  | "exerciseAttempt"
  | "helpRequest"
  | "tutorNote"
  | "user"
  | "sessionPlanItem",
  Model
>;
const mockAuth = auth as unknown as Mock;
const asUser = (role: string, id: string, centerId = "c1") =>
  mockAuth.mockResolvedValue({ user: { id, role, centerId, name: "Test User" } });
const req = (url: string, body: unknown): NextRequest =>
  new NextRequest(`http://localhost${url}`, { method: "POST", body: JSON.stringify(body) });
const params = (id: string) => ({ params: Promise.resolve({ id }) });

/** The single row written to ActivityLog by the last createMany call. */
const lastRow = (): Record<string, unknown> => {
  const calls = db.activityLog.createMany.mock.calls;
  expect(calls.length).toBeGreaterThan(0);
  return calls[calls.length - 1][0].data[0];
};

beforeEach(() => {
  vi.clearAllMocks();
  db.studentSessionEnrollment.findUnique.mockResolvedValue({ id: "e1", studentId: "st1", centreId: "c1", endedAt: null, session: { status: "LIVE" } });
  db.activityLog.createMany.mockResolvedValue({ count: 1 });
});

describe("recordWork", () => {
  it("takes the student and centre from the enrolment, never from the caller", async () => {
    await recordWork(prisma, { enrollmentId: "e1", type: "EXERCISE_START", activityId: "x1" });
    expect(lastRow()).toMatchObject({
      enrollmentId: "e1",
      studentId: "st1",
      centreId: "c1",
      activityType: "EXERCISE_START",
      activityId: "x1",
    });
  });

  it("de-duplicates retried client events by clientEventId", async () => {
    db.activityLog.createMany.mockResolvedValueOnce({ count: 0 });
    const result = await recordWork(prisma, { enrollmentId: "e1", type: "HELP_REQUESTED", clientEventId: "uuid-1" });
    expect(db.activityLog.createMany.mock.calls[0][0]).toMatchObject({ skipDuplicates: true });
    expect(lastRow()).toMatchObject({ clientEventId: "uuid-1" });
    expect(result).toEqual({ recorded: false });
  });

  it("rejects an unknown event type and a missing enrolment", async () => {
    await expect(recordWork(prisma, { enrollmentId: "e1", type: "NOPE" as never })).rejects.toThrow(/event type/);
    db.studentSessionEnrollment.findUnique.mockResolvedValueOnce(null);
    await expect(recordWork(prisma, { enrollmentId: "gone", type: "TUTOR_NOTE" })).rejects.toThrow(/enrolment/);
    expect(db.activityLog.createMany).not.toHaveBeenCalled();
  });

  it("covers online, paper, tutor and plan work", () => {
    expect(WORK_EVENTS).toEqual(
      expect.arrayContaining([
        "EXERCISE_START",
        "EXERCISE_SUBMIT",
        "PAPER_UPLOAD",
        "PAPER_MARKED",
        "TUTOR_NOTE",
        "HELP_REQUESTED",
        "PLAN_ACTIVITY_STARTED",
        "PLAN_ACTIVITY_COMPLETED",
      ]),
    );
  });
});

describe("routes write to the work record", () => {
  it("exercise start in a session records EXERCISE_START", async () => {
    asUser("STUDENT", "st1");
    db.exercise.findUnique.mockResolvedValue({ id: "x1", maxScore: 10, isActive: true, lesson: null, ageLesson: { title: "Fractions", centreId: null } });
    db.exerciseAttempt.findFirst.mockResolvedValue(null);
    db.exerciseAttempt.create.mockResolvedValue({ id: "a1" });
    const res = await startExercise(req("/api/v1/exercises/x1/start", { sessionEnrollmentId: "e1" }), params("x1"));
    expect(res.status).toBeLessThan(300);
    expect(lastRow()).toMatchObject({ activityType: "EXERCISE_START", activityId: "x1", enrollmentId: "e1" });
    // the matching computer item in the student's plan moves to IN_PROGRESS
    expect(db.sessionPlanItem.updateMany.mock.calls[0][0]).toMatchObject({
      where: { enrollmentId: "e1", exerciseId: "x1", kind: "COMPUTER", status: "TODO" },
      data: { status: "IN_PROGRESS" },
    });
  });

  it("exercise start outside a session records nothing", async () => {
    asUser("STUDENT", "st1");
    db.exercise.findUnique.mockResolvedValue({ id: "x1", maxScore: 10, isActive: true, lesson: null, ageLesson: { title: "Fractions", centreId: null } });
    db.exerciseAttempt.findFirst.mockResolvedValue(null);
    db.exerciseAttempt.create.mockResolvedValue({ id: "a1" });
    await startExercise(req("/api/v1/exercises/x1/start", {}), params("x1"));
    expect(db.activityLog.createMany).not.toHaveBeenCalled();
  });

  it("exercise submit in a session records EXERCISE_SUBMIT with the score", async () => {
    asUser("STUDENT", "st1");
    db.exerciseAttempt.findUnique.mockResolvedValue({
      id: "a1",
      studentId: "st1",
      exerciseId: "x1",
      status: "IN_PROGRESS",
      sessionEnrollmentId: "e1",
      homeworkAssignmentId: null,
      sessionEnrollment: { endedAt: null, session: { status: "LIVE" } },
      exercise: { id: "x1", title: "T", exerciseType: "NUMERICAL", expectedAnswers: [{ answer: "4" }], maxScore: 10 },
    });
    db.exerciseAttempt.updateMany.mockResolvedValue({ count: 1 });
    const res = await submitExercise(
      req("/api/v1/exercises/x1/submit", { attemptId: "a1", answers: [{ questionIndex: 0, answer: "4" }] }),
      params("x1"),
    );
    expect(res.status).toBe(200);
    expect(lastRow()).toMatchObject({
      activityType: "EXERCISE_SUBMIT",
      activityId: "x1",
      details: { attemptId: "a1", score: 10, maxScore: 10 },
    });
    expect(db.sessionPlanItem.updateMany.mock.calls[0][0]).toMatchObject({
      where: { enrollmentId: "e1", exerciseId: "x1", kind: "COMPUTER", status: { in: ["TODO", "IN_PROGRESS"] } },
      data: { status: "DONE" },
    });
  });

  // AUD-security-7 (C-M3): once the session has ended for the student, exercises no longer write into it.
  describe("after the session ended for the student", () => {
    const exercise = { id: "x1", maxScore: 10, isActive: true, lesson: null, ageLesson: { title: "Fractions", centreId: null } };
    const endedAttempt = (sessionEnrollment: unknown) => ({
      id: "a1",
      studentId: "st1",
      exerciseId: "x1",
      status: "IN_PROGRESS",
      sessionEnrollmentId: "e1",
      homeworkAssignmentId: null,
      sessionEnrollment,
      exercise: { id: "x1", title: "T", exerciseType: "NUMERICAL", expectedAnswers: [{ answer: "4" }], maxScore: 10 },
    });

    it("start with an ended enrolment gets 409 ENDED_FOR_STUDENT and writes nothing", async () => {
      asUser("STUDENT", "st1");
      db.exercise.findUnique.mockResolvedValue(exercise);
      db.studentSessionEnrollment.findUnique.mockResolvedValue({ studentId: "st1", endedAt: new Date(), session: { status: "LIVE" } });
      const res = await startExercise(req("/api/v1/exercises/x1/start", { sessionEnrollmentId: "e1" }), params("x1"));
      expect(res.status).toBe(409);
      expect((await res.json()).error).toBe(ENDED_FOR_STUDENT);
      expect(db.exerciseAttempt.create).not.toHaveBeenCalled();
      expect(db.activityLog.createMany).not.toHaveBeenCalled();
      expect(db.sessionPlanItem.updateMany).not.toHaveBeenCalled();
    });

    it("start in a session that is not running gets 409", async () => {
      asUser("STUDENT", "st1");
      db.exercise.findUnique.mockResolvedValue(exercise);
      db.studentSessionEnrollment.findUnique.mockResolvedValue({ studentId: "st1", endedAt: null, session: { status: "COMPLETED" } });
      const res = await startExercise(req("/api/v1/exercises/x1/start", { sessionEnrollmentId: "e1" }), params("x1"));
      expect(res.status).toBe(409);
      expect(db.exerciseAttempt.create).not.toHaveBeenCalled();
    });

    it("submit after the end saves the attempt but writes no work record and no plan item DONE", async () => {
      asUser("STUDENT", "st1");
      db.exerciseAttempt.findUnique.mockResolvedValue(endedAttempt({ endedAt: new Date(), session: { status: "LIVE" } }));
      db.exerciseAttempt.updateMany.mockResolvedValue({ count: 1 });
      const res = await submitExercise(
        req("/api/v1/exercises/x1/submit", { attemptId: "a1", answers: [{ questionIndex: 0, answer: "4" }] }),
        params("x1"),
      );
      expect(res.status).toBe(200);
      expect(db.exerciseAttempt.updateMany).toHaveBeenCalled();
      expect(db.activityLog.createMany).not.toHaveBeenCalled();
      expect(db.sessionPlanItem.updateMany).not.toHaveBeenCalled();
    });

    it("homework without an enrolment is unaffected", async () => {
      asUser("STUDENT", "st1");
      db.exerciseAttempt.findUnique.mockResolvedValue({ ...endedAttempt(null), sessionEnrollmentId: null, homeworkAssignmentId: "hw1" });
      db.exerciseAttempt.updateMany.mockResolvedValue({ count: 1 });
      db.homeworkExercise.count.mockResolvedValue(0);
      const res = await submitExercise(
        req("/api/v1/exercises/x1/submit", { attemptId: "a1", answers: [{ questionIndex: 0, answer: "4" }] }),
        params("x1"),
      );
      expect(res.status).toBe(200);
      expect((prisma as unknown as { homeworkAssignment: Model }).homeworkAssignment.updateMany).toHaveBeenCalled();
    });
  });

  // C-L11: submitted client JSON is checked before it is stored.
  it.each([
    ["a negative timeSpent", { timeSpent: -5 }],
    ["too many answers", { answers: Array.from({ length: 501 }, (_, i) => ({ questionIndex: i })) }],
    ["questionTimes that is not a list", { questionTimes: "lots" }],
  ])("submit with %s gets 400", async (_label, extra) => {
    asUser("STUDENT", "st1");
    const res = await submitExercise(
      req("/api/v1/exercises/x1/submit", { attemptId: "a1", answers: [{ questionIndex: 0, answer: "4" }], ...extra }),
      params("x1"),
    );
    expect(res.status).toBe(400);
    expect(db.exerciseAttempt.updateMany).not.toHaveBeenCalled();
  });

  it("a help request records HELP_REQUESTED", async () => {
    asUser("STUDENT", "st1");
    db.studentSessionEnrollment.findUnique.mockResolvedValue({
      id: "e1",
      studentId: "st1",
      centreId: "c1",
      session: { id: "s1", title: "S", status: "LIVE", tutorId: "t1" },
    });
    db.helpRequest.findFirst.mockResolvedValue(null);
    db.helpRequest.create.mockResolvedValue({ id: "h1", student: { id: "st1", name: "S" }, enrollment: { session: { id: "s1", title: "S" } } });
    const res = await requestHelp(req("/api/academic/help-requests", { sessionEnrollmentId: "e1", helpText: "stuck" }));
    expect(res.status).toBeLessThan(300);
    expect(lastRow()).toMatchObject({ activityType: "HELP_REQUESTED", activityId: "h1", enrollmentId: "e1" });
  });

  it("a tutor note on an enrolment records TUTOR_NOTE without the note text", async () => {
    asUser("TEACHER", "t1");
    db.user.findUnique.mockResolvedValue({ centerId: "c1", role: "STUDENT" });
    db.tutorNote.create.mockResolvedValue({ id: "n1" });
    const res = await createNote(
      req("/api/v1/tutor-notes", { studentId: "st1", enrollmentId: "e1", content: "private words" }),
    );
    expect(res.status).toBeLessThan(300);
    const row = lastRow();
    expect(row).toMatchObject({ activityType: "TUTOR_NOTE", activityId: "n1", details: { visibility: "INTERNAL" } });
    expect(JSON.stringify(row)).not.toContain("private words");
  });
});

describe("TC-10 audit entries for tutoring actions", () => {
  it("a tutor note is audited as TutorNote without its text", async () => {
    asUser("TEACHER", "t1");
    db.user.findUnique.mockResolvedValue({ centerId: "c1", role: "STUDENT" });
    db.tutorNote.create.mockResolvedValue({ id: "n1" });
    await createNote(req("/api/v1/tutor-notes", { studentId: "st1", enrollmentId: "e1", content: "private words" }));
    expect(auditCreate).toHaveBeenCalledWith("t1", expect.any(String), "TEACHER", "TutorNote", "n1", expect.any(Object), "c1", undefined);
    expect(JSON.stringify((auditCreate as Mock).mock.calls[0])).not.toContain("private words");
  });

  it("a help request is audited as HelpRequest in the student's centre", async () => {
    asUser("STUDENT", "st1");
    db.studentSessionEnrollment.findUnique.mockResolvedValue({ id: "e1", studentId: "st1", centreId: "c1", session: { id: "s1", title: "S", status: "LIVE", tutorId: "t1" } });
    db.helpRequest.findFirst.mockResolvedValue(null);
    db.helpRequest.create.mockResolvedValue({ id: "h1", student: { id: "st1", name: "S" }, enrollment: { session: { id: "s1", title: "S" } } });
    await requestHelp(req("/api/academic/help-requests", { sessionEnrollmentId: "e1", helpText: "stuck" }));
    expect(auditCreate).toHaveBeenCalledWith("st1", expect.any(String), "STUDENT", "HelpRequest", "h1", expect.objectContaining({ enrollmentId: "e1" }), "c1", undefined);
  });

  it("a help request status change is audited with before and after", async () => {
    asUser("TEACHER", "t1");
    db.helpRequest.findUnique.mockResolvedValue({
      id: "h1",
      status: "PENDING",
      centreId: "c1",
      acknowledgedAt: null,
      resolvedById: null,
      responseText: null,
      student: { id: "st1", name: "S", email: "s@x", centerId: "c1", parentId: null },
      enrollment: { id: "e1", session: { id: "s1", title: "S", startTime: new Date(), sessionMode: "PHYSICAL", tutorId: "t1" } },
      resolvedBy: null,
    });
    db.helpRequest.updateManyAndReturn.mockResolvedValue([{ id: "h1" }]);
    db.notification.updateMany.mockResolvedValue({ count: 1 });
    const res = await patchHelp(new NextRequest("http://x/api/academic/help-requests/h1", { method: "PATCH", body: JSON.stringify({ status: "RESOLVED", responseText: "Done" }) }), {
      params: Promise.resolve({ id: "h1" }),
    });
    expect(res.status).toBe(200);
    // Every changed field is in the snapshot, not just status (a reply-only update must show the reply).
    expect(auditUpdate).toHaveBeenCalledWith(
      "t1", expect.any(String), "TEACHER", "HelpRequest", "h1",
      expect.objectContaining({ status: "PENDING", responseText: null, resolvedById: null }),
      expect.objectContaining({ status: "RESOLVED", responseText: "Done", resolvedById: "t1" }),
      "c1", undefined,
    );
  });
});

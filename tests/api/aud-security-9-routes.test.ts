// @featuretrace:same-origin — AUD-security-9: the routes refuse the Low-severity bad inputs and record what they missed.
// Layer: test
// Data flow: route handlers with mocked Prisma (centre-scoped)
// Related: tasks/archive/audit/AUD-security-9.md
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog, auditUpdate } from "@/lib/audit";
import { canReadStudent } from "@/lib/tutor-student-access";
import { GET as helpList, POST as helpCreate } from "@/app/api/academic/help-requests/route";
import { GET as helpOne } from "@/app/api/academic/help-requests/[id]/route";
import { POST as presence } from "@/app/api/academic/sessions/presence/route";
import { GET as noteOne } from "@/app/api/v1/tutor-notes/[id]/route";
import { POST as noteCreate } from "@/app/api/v1/tutor-notes/route";
import { PATCH as homeworkPatch } from "@/app/api/v1/homework/[id]/route";
import { PATCH as mePatch } from "@/app/api/users/me/route";
import { POST as classCreate } from "@/app/api/academic/classes/route";
import { POST as feePlanCreate } from "@/app/api/finance/fee-plans/route";
import { PUT as feePlanPut, DELETE as feePlanDelete } from "@/app/api/finance/fee-plans/[id]/route";
import { PATCH as enrolmentPatch } from "@/app/api/academic/sessions/[sessionId]/students/[studentId]/route";
import { PATCH as modePut } from "@/app/api/academic/sessions/[sessionId]/mode/route";
import { POST as suggest } from "@/app/api/v1/lessons/[lessonId]/suggestions/route";
import { GET as exportCsv } from "@/app/api/v1/assessment-export/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(), auditCreate: vi.fn(), auditUpdate: vi.fn(), auditDelete: vi.fn() }));
vi.mock("@/lib/notifications-db", () => ({ notify: vi.fn(), notifyAll: vi.fn(), settleNotifications: vi.fn(async () => 0) }));
vi.mock("@/lib/marking/ownership-db", () => ({ markBlock: vi.fn(async () => null), releaseClaim: vi.fn() }));
vi.mock("@/lib/tutor-student-access", () => ({
  canReadStudent: vi.fn(async () => true),
  canReadStudentRecord: vi.fn(async () => true),
  studentReadWhere: vi.fn(async () => ({ role: "STUDENT", centerId: "c1" })),
}));
// Every model method is a vi.fn on first use; $transaction runs the callback with the same client.
vi.mock("@/lib/prisma", () => {
  const model = () => new Proxy({} as Record<string, Mock>, { get: (t, k: string) => (t[k] ??= vi.fn()) });
  const models: Record<string, unknown> = {};
  const prisma: Record<string, unknown> = new Proxy(models, {
    get: (t, k: string) =>
      k === "$transaction"
        ? (t[k] ??= vi.fn(async (arg: unknown) => (typeof arg === "function" ? arg(prisma) : Promise.all(arg as Promise<unknown>[]))))
        : (t[k] ??= model()),
  });
  return { prisma };
});

const db = prisma as unknown as Record<string, Record<string, Mock>>;
const as = (role: string, id = "u1", centerId = "c1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId, name: "Tess", email: "t@x" } });
const req = (url: string, method: string, body?: unknown) =>
  new NextRequest(`http://x${url}`, { method, body: body === undefined ? undefined : JSON.stringify(body), headers: { "x-real-ip": "1.2.3.4" } });
const ctx = <T,>(p: T) => ({ params: Promise.resolve(p) });

beforeEach(() => {
  vi.clearAllMocks();
  db.center.findUnique.mockResolvedValue({ timezone: "Australia/Sydney", settings: {} });
});

describe("help requests (B-L3, B-L4)", () => {
  it("neg: finance and the assessor can't read the queue or a request", async () => {
    as("FINANCE_ADMIN");
    expect((await helpList(req("/api/academic/help-requests", "GET"))).status).toBe(403);
    as("ASSESSOR");
    db.helpRequest.findUnique.mockResolvedValueOnce({ id: "h1", studentId: "s1", centreId: "c1" });
    expect((await helpOne(req("/api/academic/help-requests/h1", "GET"), ctx({ id: "h1" }))).status).toBe(404);
  });
  it("neg: a message that isn't text or is too long is refused before anything is read", async () => {
    as("STUDENT");
    expect((await helpCreate(req("/x", "POST", { sessionEnrollmentId: "e1", helpText: { a: 1 } }))).status).toBe(400);
    expect((await helpCreate(req("/x", "POST", { sessionEnrollmentId: "e1", helpText: "x".repeat(2001) }))).status).toBe(400);
    expect(db.studentSessionEnrollment.findUnique).not.toHaveBeenCalled();
  });
  it("pos: a tutor still reads a request of their centre", async () => {
    as("TEACHER");
    db.helpRequest.findUnique.mockResolvedValueOnce({ id: "h1", studentId: "s1", centreId: "c1" });
    expect((await helpOne(req("/api/academic/help-requests/h1", "GET"), ctx({ id: "h1" }))).status).toBe(200);
  });
});

describe("presence (B-L5)", () => {
  const enrolment = (over: Record<string, unknown>) => ({
    id: "e1", studentId: "u1", sessionId: "se1", centreId: "c1", lastActiveAt: new Date(Date.now() - 30_000), activeMs: 0,
    endedAt: null, session: { status: "LIVE" }, ...over,
  });
  it("neg: a heartbeat after the student's part ended, or after the session, adds nothing (409)", async () => {
    as("STUDENT");
    for (const over of [{ endedAt: new Date() }, { session: { status: "COMPLETED" } }]) {
      db.studentSessionEnrollment.findUnique.mockResolvedValueOnce(enrolment(over));
      const res = await presence(req("/x", "POST", { sessionId: "se1", enrollmentId: "e1", event: "HEARTBEAT" }));
      expect(res.status).toBe(409);
    }
    expect(db.sessionPresenceLog.create).not.toHaveBeenCalled();
    expect(db.studentSessionEnrollment.updateMany).not.toHaveBeenCalled();
  });
  it("pos: a live enrolment still counts", async () => {
    as("STUDENT");
    db.studentSessionEnrollment.findUnique.mockResolvedValueOnce(enrolment({}));
    db.studentSessionEnrollment.updateMany.mockResolvedValueOnce({ count: 1 });
    expect((await presence(req("/x", "POST", { sessionId: "se1", enrollmentId: "e1", event: "HEARTBEAT" }))).status).toBe(200);
  });
});

describe("tutor notes (C-L4, C-L5)", () => {
  it("neg: finance can't read a note by id", async () => {
    as("FINANCE_ADMIN");
    db.tutorNote.findUnique.mockResolvedValueOnce({ id: "n1", studentId: "s1", visibility: "INTERNAL" });
    expect((await noteOne(req("/x", "GET"), ctx({ id: "n1" }))).status).toBe(404);
  });
  it("neg: another centre's course on a new note → 404, nothing written", async () => {
    as("TEACHER");
    db.user.findUnique.mockResolvedValueOnce({ centerId: "c1", role: "STUDENT" });
    db.course.findFirst.mockResolvedValueOnce(null);
    const res = await noteCreate(req("/x", "POST", { studentId: "s1", courseId: "other-centre-course", content: "Good work" }));
    expect(res.status).toBe(404);
    expect(db.course.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "other-centre-course", centerId: "c1" } }));
    expect(db.tutorNote.create).not.toHaveBeenCalled();
  });
  it("pos: the centre's own course is accepted", async () => {
    as("TEACHER");
    db.user.findUnique.mockResolvedValueOnce({ centerId: "c1", role: "STUDENT" });
    db.course.findFirst.mockResolvedValueOnce({ id: "course1" });
    db.tutorNote.create.mockResolvedValueOnce({ id: "n1", studentId: "s1", visibility: "INTERNAL" });
    expect((await noteCreate(req("/x", "POST", { studentId: "s1", courseId: "course1", content: "Good work" }))).status).toBe(201);
  });
});

describe("homework grading (C-L7)", () => {
  const hw = { id: "h1", status: "SUBMITTED", totalMaxScore: 10, totalScore: null, exercise: { maxScore: 10 }, student: { centerId: "c1" } };
  it("neg: a score above the maximum, or non-text feedback, is refused", async () => {
    as("TEACHER");
    db.homeworkAssignment.findUnique.mockResolvedValue(hw);
    expect((await homeworkPatch(req("/x", "PATCH", { status: "GRADED", totalScore: 11 }), ctx({ id: "h1" }))).status).toBe(400);
    expect((await homeworkPatch(req("/x", "PATCH", { feedback: { a: 1 } }), ctx({ id: "h1" }))).status).toBe(400);
    expect(db.homeworkAssignment.update).not.toHaveBeenCalled();
  });
  it("edge: exactly the maximum is fine", async () => {
    as("TEACHER");
    db.homeworkAssignment.findUnique.mockResolvedValue(hw);
    db.homeworkAssignment.update.mockResolvedValueOnce({ ...hw, status: "GRADED", totalScore: 10, studentId: "s1" });
    expect((await homeworkPatch(req("/x", "PATCH", { totalScore: 10 }), ctx({ id: "h1" }))).status).toBe(200);
  });
});

describe("own profile (C-L8)", () => {
  it.each([{ themePreference: "PINK" }, { ageTier: "TIER9" }, { name: "x".repeat(101) }, { name: 5 }, { languagePreference: "<script>" }, { dateOfBirth: "not a date" }, { bio: 7 }])(
    "neg: %o → 400, nothing written",
    async (body) => {
      as("TEACHER");
      expect((await mePatch(req("/api/users/me", "PATCH", body))).status).toBe(400);
      expect(db.user.update).not.toHaveBeenCalled();
    },
  );
  it("pos: a valid theme and name are saved (name trimmed)", async () => {
    as("TEACHER");
    db.user.update.mockResolvedValueOnce({ id: "u1" });
    expect((await mePatch(req("/api/users/me", "PATCH", { themePreference: "DARK", name: " Tess Tutor " }))).status).toBe(200);
    expect(db.user.update.mock.calls[0][0].data).toEqual({ themePreference: "DARK", name: "Tess Tutor" });
  });
});

describe("classes (C-L12)", () => {
  it("edge: a super admin's class for another centre's tutor lands in the tutor's centre", async () => {
    as("SUPER_ADMIN", "admin", "home-centre");
    db.user.findUnique.mockResolvedValueOnce({ centerId: "c2", role: "TEACHER" });
    db.classCohort.create.mockResolvedValueOnce({ id: "k1", name: "Maths", teacherId: "t2", maxCapacity: 6, centreId: "c2" });
    const res = await classCreate(req("/x", "POST", { name: "Maths", subject: "Maths", startDate: "2027-01-01", teacherId: "t2" }));
    expect(res.status).toBe(201);
    expect(db.classCohort.create.mock.calls[0][0].data.centreId).toBe("c2");
  });
});

describe("fee plans (A-L4, A-L5)", () => {
  it("neg: a negative amount or a bad frequency is refused; nothing created", async () => {
    as("CENTER_ADMIN");
    expect((await feePlanCreate(req("/x", "POST", { name: "Term", amount: -1, frequency: "TERM" }))).status).toBe(400);
    expect((await feePlanCreate(req("/x", "POST", { name: "Term", amount: 10, frequency: "SOMETIMES" }))).status).toBe(400);
    expect(db.feePlan.create).not.toHaveBeenCalled();
  });
  it("neg: an edit naming another centre's course is refused", async () => {
    as("CENTER_ADMIN");
    db.feePlan.findUnique.mockResolvedValueOnce({ id: "fp1", centreId: "c1", name: "Term", amount: 10, frequency: "TERM", status: "ACTIVE" });
    db.course.count.mockResolvedValueOnce(0);
    expect((await feePlanPut(req("/x", "PUT", { applicableCourses: ["foreign"] }), ctx({ id: "fp1" }))).status).toBe(400);
    expect(db.feePlan.update).not.toHaveBeenCalled();
  });
  it("pos: a valid plan is created with a Decimal amount in the caller's centre", async () => {
    as("CENTER_ADMIN");
    db.feePlan.create.mockResolvedValueOnce({ id: "fp1", name: "Term", amount: { toString: () => "250" }, frequency: "TERM", status: "ACTIVE" });
    expect((await feePlanCreate(req("/x", "POST", { name: "Term", amount: 250, frequency: "TERM" }))).status).toBe(201);
    expect(db.feePlan.create.mock.calls[0][0].data).toMatchObject({ name: "Term", frequency: "TERM", centreId: "c1" });
  });
  it("edge: DELETE of a plan nothing uses archives it (never a hard delete) and audits the change", async () => {
    as("CENTER_ADMIN");
    db.feePlan.findUnique.mockResolvedValueOnce({ id: "fp1", centreId: "c1", name: "Term", amount: 10, frequency: "TERM", status: "ACTIVE", invoices: [] });
    db.feePlan.update.mockResolvedValueOnce({ id: "fp1", status: "ARCHIVED" });
    expect((await feePlanDelete(req("/x", "DELETE"), ctx({ id: "fp1" }))).status).toBe(200);
    expect(db.feePlan.update).toHaveBeenCalledWith({ where: { id: "fp1" }, data: { status: "ARCHIVED" } });
    expect(db.feePlan.delete).not.toHaveBeenCalled();
    expect(auditUpdate).toHaveBeenCalled();
  });
});

describe("enrolment PATCH (B-L12)", () => {
  it.each([{ notes: 5 }, { notes: "x".repeat(2001) }, { completed: "yes" }, { courseId: 7 }, { exerciseContent: { big: "x".repeat(60_000) } }])(
    "neg: %# → 400 before any read",
    async (body) => {
      as("TEACHER");
      expect((await enrolmentPatch(req("/x", "PATCH", body), ctx({ sessionId: "se1", studentId: "s1" }))).status).toBe(400);
      expect(db.session.findUnique).not.toHaveBeenCalled();
    },
  );
});

describe("session links and audit centre (B-L8, B-L2)", () => {
  const live = { id: "se1", centreId: "c2", tutorId: "t1", status: "SCHEDULED", sessionMode: "PHYSICAL", meetingLink: null, physicalLocation: "Room 1", startTime: new Date(), endTime: null, duration: 60 };
  it("neg: a javascript: meeting link is refused", async () => {
    as("CENTER_ADMIN", "u1", "c2");
    db.session.findUnique.mockResolvedValueOnce(live);
    expect((await modePut(req("/x", "PATCH", { sessionMode: "ONLINE", meetingLink: "javascript:alert(1)" }), ctx({ sessionId: "se1" }))).status).toBe(400);
    expect(db.session.update).not.toHaveBeenCalled();
  });
  it("pos: a super admin's change is audited against the session's centre, not their own", async () => {
    as("SUPER_ADMIN", "admin", "home-centre");
    db.session.findUnique.mockResolvedValueOnce(live);
    db.session.update.mockResolvedValueOnce({ ...live, sessionMode: "ONLINE", meetingLink: "https://zoom.us/j/1" });
    expect((await modePut(req("/x", "PATCH", { sessionMode: "ONLINE", meetingLink: "https://zoom.us/j/1" }), ctx({ sessionId: "se1" }))).status).toBe(200);
    expect((auditUpdate as Mock).mock.calls[0][7]).toBe("c2");
  });
});

describe("lesson suggestions (A-L10)", () => {
  it("neg: a second waiting suggestion from the same tutor for the same lesson → 409, no new request", async () => {
    as("TEACHER");
    db.ageAssessmentLesson.findFirst.mockResolvedValueOnce({ id: "L1", title: "Fractions", estimatedMinutes: 30, centreId: null });
    db.approvalRequest.count.mockResolvedValueOnce(1);
    const res = await suggest(req("/x", "POST", { title: "x" }), ctx({ lessonId: "L1" }));
    expect(res.status).toBe(409);
    expect(db.approvalRequest.create).not.toHaveBeenCalled();
  });
});

describe("assessment export (C-L13)", () => {
  it("pos: the export is audited with its row count and reads only the students the user may read", async () => {
    as("TEACHER");
    db.studentAgeAssessment.findMany.mockResolvedValueOnce([]);
    const res = await exportCsv(req("/api/v1/assessment-export", "GET"));
    expect(res.status).toBe(200);
    expect(db.studentAgeAssessment.findMany.mock.calls[0][0].where.student).toEqual({ role: "STUDENT", centerId: "c1" });
    expect(createAuditLog).toHaveBeenCalledWith(expect.objectContaining({ resourceType: "AssessmentExport", afterState: expect.objectContaining({ rows: 0 }), ipAddress: "1.2.3.4" }));
  });
});

it("unused import guard", () => expect(canReadStudent).toBeDefined());

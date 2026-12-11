// @featuretrace:session-ended-edits — AUD-security-5: no adding or removing students, and no moving or renaming by a tutor, once a session has ended.
// Layer: test
// Data flow: tests → POST/DELETE sessions/[sessionId]/students[/studentId], PUT sessions/[sessionId] → 409 before any write (centre-scoped)
// Related: lib/tutoring/session-end.ts
//          app/api/academic/sessions/[sessionId]/students/route.ts
//          app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts
//          app/api/academic/sessions/[sessionId]/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditDelete, auditUpdate } from "@/lib/audit";
import { enrolmentAddBlock, enrolmentRemoveBlock, endedSessionEditBlock } from "@/lib/tutoring/session-end";
import { POST as addStudent } from "@/app/api/academic/sessions/[sessionId]/students/route";
import { DELETE as removeStudent } from "@/app/api/academic/sessions/[sessionId]/students/[studentId]/route";
import { PUT as putSession } from "@/app/api/academic/sessions/[sessionId]/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn(), auditDelete: vi.fn() }));
vi.mock("@/lib/catchups", () => ({ ensureCatchUpsForSessions: vi.fn().mockResolvedValue([]) }));
vi.mock("@/lib/prisma", () => {
  const client = {
    session: { findUnique: vi.fn(), update: vi.fn(), findMany: vi.fn().mockResolvedValue([]) },
    user: { findUnique: vi.fn() },
    studentSessionEnrollment: { findUnique: vi.fn(), deleteMany: vi.fn(), create: vi.fn(), count: vi.fn() },
    notification: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
    center: { findUnique: vi.fn().mockResolvedValue({ timezone: "Australia/Sydney", settings: {} }) },
    $executeRaw: vi.fn(),
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((fn: (tx: typeof client) => unknown) => fn(client));
  return { prisma: client };
});

const db = prisma as unknown as {
  session: Record<"findUnique" | "update", Mock>;
  user: Record<"findUnique", Mock>;
  studentSessionEnrollment: Record<"findUnique" | "deleteMany" | "create" | "count", Mock>;
};
const as = (role: string, id = "t1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId: "c1", name: "U" } });
const req = (url: string, method: string, body?: unknown): NextRequest =>
  new NextRequest(`http://x${url}`, { method, body: body === undefined ? undefined : JSON.stringify(body) });

const NO_WORK = { outcomes: 0, tutorNotes: 0, paperWork: 0, exerciseAttempts: 0, helpRequests: 0, homeworkAssignments: 0, presenceLogs: 0, activityLogs: 0 };
const enrolment = (over: Record<string, unknown> = {}) => ({
  id: "e1", courseId: null, lessonId: null, endedAt: null, wrapUpAt: null, report: null,
  student: { id: "s1", name: "Sam", centerId: "c1" }, _count: NO_WORK, ...over,
});
const remove = () => removeStudent(req("/api/academic/sessions/sess1/students/s1", "DELETE"), { params: Promise.resolve({ sessionId: "sess1", studentId: "s1" }) });
const add = () => addStudent(req("/api/academic/sessions/sess1/students", "POST", { studentId: "s9" }), { params: Promise.resolve({ sessionId: "sess1" }) });
const put = (body: unknown) => putSession(req("/api/academic/sessions/sess1", "PUT", body), { params: Promise.resolve({ sessionId: "sess1" }) });

const START = new Date("2026-12-08T05:00:00Z");
const END = new Date("2026-12-08T06:00:00Z");
const sessionRow = (status: string) => ({
  id: "sess1", tutorId: "t1", centreId: "c1", status, title: "Maths", startTime: START, endTime: END, duration: 60,
  maxStudents: 6, sessionMode: "ONLINE", physicalLocation: null, studentEnrollments: [],
});

beforeEach(() => {
  vi.clearAllMocks();
  as("TEACHER");
});

describe("rules", () => {
  it("students join only a session that has not ended", () => {
    expect(enrolmentAddBlock("SCHEDULED")).toBeNull();
    expect(enrolmentAddBlock("LIVE")).toBeNull();
    expect(enrolmentAddBlock("COMPLETED")).toMatch(/ended/);
    expect(enrolmentAddBlock("CANCELLED")).toMatch(/cancelled/);
  });

  it("removal only undoes a booking: scheduled, never ended or wrapped up, no work", () => {
    const e = { endedAt: null, wrapUpAt: null, report: null, _count: NO_WORK };
    expect(enrolmentRemoveBlock("SCHEDULED", e)).toBeNull();
    expect(enrolmentRemoveBlock("LIVE", e)).toMatch(/End the session for this student/);
    expect(enrolmentRemoveBlock("COMPLETED", e)).toMatch(/ended/);
    expect(enrolmentRemoveBlock("CANCELLED", e)).toMatch(/cancelled/);
    expect(enrolmentRemoveBlock("SCHEDULED", { ...e, endedAt: END })).toMatch(/ended/);
    expect(enrolmentRemoveBlock("SCHEDULED", { ...e, wrapUpAt: END })).toMatch(/ended/);
    expect(enrolmentRemoveBlock("SCHEDULED", { ...e, report: { id: "r1" } })).toMatch(/work recorded/);
    expect(enrolmentRemoveBlock("SCHEDULED", { ...e, _count: { ...NO_WORK, tutorNotes: 1 } })).toMatch(/work recorded/);
  });

  it("a tutor can't change times or title of an ended session; a leader can; unchanged values pass", () => {
    const s = { status: "COMPLETED" as const, title: "Maths", startTime: START, endTime: END };
    expect(endedSessionEditBlock("TEACHER", s, { endTime: new Date("2026-12-09T06:00:00Z") })).toMatch(/Ask a supervisor/);
    expect(endedSessionEditBlock("TEACHER", { ...s, status: "CANCELLED" }, { title: "New" })).toMatch(/Ask a supervisor/);
    expect(endedSessionEditBlock("TEACHER", s, { title: "Maths", startTime: new Date(START), endTime: new Date(END) })).toBeNull();
    expect(endedSessionEditBlock("CENTER_SUPERVISOR", s, { title: "New" })).toBeNull();
    expect(endedSessionEditBlock("TEACHER", { ...s, status: "LIVE" }, { title: "New" })).toBeNull();
    expect(endedSessionEditBlock("TEACHER", { ...s, endTime: null }, { endTime: END })).toMatch(/Ask a supervisor/);
  });
});

describe("DELETE a student from a session", () => {
  it("refuses 409 on a completed session and deletes nothing", async () => {
    db.session.findUnique.mockResolvedValue(sessionRow("COMPLETED"));
    db.studentSessionEnrollment.findUnique.mockResolvedValue(enrolment({ endedAt: END, wrapUpAt: END, report: { id: "r1" } }));
    const res = await remove();
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/ended/);
    expect(db.studentSessionEnrollment.deleteMany).not.toHaveBeenCalled();
    expect(auditDelete).not.toHaveBeenCalled();
  });

  it("refuses 409 on a scheduled session when the student already has work", async () => {
    db.session.findUnique.mockResolvedValue(sessionRow("SCHEDULED"));
    db.studentSessionEnrollment.findUnique.mockResolvedValue(enrolment({ _count: { ...NO_WORK, paperWork: 1 } }));
    expect((await remove()).status).toBe(409);
    expect(db.studentSessionEnrollment.deleteMany).not.toHaveBeenCalled();
  });

  it("removes a booking from a scheduled session with no work, and audits it", async () => {
    db.session.findUnique.mockResolvedValue(sessionRow("SCHEDULED"));
    db.studentSessionEnrollment.findUnique.mockResolvedValue(enrolment());
    db.studentSessionEnrollment.deleteMany.mockResolvedValue({ count: 1 });
    expect((await remove()).status).toBe(200);
    const where = db.studentSessionEnrollment.deleteMany.mock.calls[0][0].where;
    expect(where).toMatchObject({ id: "e1", session: { status: "SCHEDULED" }, endedAt: null, wrapUpAt: null, report: { is: null }, paperWork: { none: {} } });
    expect(auditDelete).toHaveBeenCalled();
  });

  it("refuses 409 and audits nothing when the session started or work landed between the check and the delete", async () => {
    db.session.findUnique.mockResolvedValue(sessionRow("SCHEDULED"));
    db.studentSessionEnrollment.findUnique.mockResolvedValue(enrolment());
    db.studentSessionEnrollment.deleteMany.mockResolvedValue({ count: 0 });
    const res = await remove();
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/changed meanwhile/);
    expect(auditDelete).not.toHaveBeenCalled();
  });
});

describe("POST a student into a session", () => {
  it.each(["COMPLETED", "CANCELLED"])("refuses 409 when the session is %s", async (status) => {
    as("CENTER_ADMIN", "a1");
    db.session.findUnique.mockResolvedValue(sessionRow(status));
    const res = await add();
    expect(res.status).toBe(409);
    expect(db.studentSessionEnrollment.create).not.toHaveBeenCalled();
  });
});

describe("PUT an ended session", () => {
  it("refuses a tutor's later end time on a completed session (409) and writes nothing", async () => {
    db.session.findUnique.mockResolvedValue(sessionRow("COMPLETED"));
    const res = await put({ endTime: "2026-12-09T06:00:00Z" });
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/Ask a supervisor/);
    expect(db.session.update).not.toHaveBeenCalled();
    expect(auditUpdate).not.toHaveBeenCalled();
  });

  it("refuses a tutor's new title on a completed session", async () => {
    db.session.findUnique.mockResolvedValue(sessionRow("COMPLETED"));
    expect((await put({ title: "Other" })).status).toBe(409);
  });

  it("lets a leader correct the title, audited with before and after", async () => {
    as("CENTER_SUPERVISOR", "sup1");
    db.session.findUnique.mockResolvedValue(sessionRow("COMPLETED"));
    db.session.update.mockResolvedValue({ ...sessionRow("COMPLETED"), title: "Fixed" });
    expect((await put({ title: "Fixed" })).status).toBe(200);
    expect((auditUpdate as Mock).mock.calls[0].slice(0, 8)).toEqual(["sup1", "U", "CENTER_SUPERVISOR", "Session", "sess1",
      expect.objectContaining({ title: "Maths" }), expect.objectContaining({ title: "Fixed" }), "c1"]);
  });

  it("still lets a tutor change other fields (recording link) on a completed session", async () => {
    db.session.findUnique.mockResolvedValue(sessionRow("COMPLETED"));
    db.session.update.mockResolvedValue(sessionRow("COMPLETED"));
    expect((await put({ recordingUrl: "https://example.com/r", title: "Maths" })).status).toBe(200);
  });
});

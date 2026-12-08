// @featuretrace:session-end — WF-3a: a tutor ends the session for one student, or for all; the enrolment keeps when and by whom.
// Layer: test
// Data flow: tests → POST sessions/[sessionId]/students/[studentId]/end, PUT sessions/[sessionId] (COMPLETED) → StudentSessionEnrollment.endedAt (centre-scoped)
// Related: lib/tutoring/session-end.ts
//          app/api/academic/sessions/[sessionId]/students/[studentId]/end/route.ts
//          app/api/academic/sessions/[sessionId]/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { endOpenEnrolments, studentCanWork } from "@/lib/tutoring/session-end";
import { studentState } from "@/lib/tutoring/console";
import { POST as endStudent } from "@/app/api/academic/sessions/[sessionId]/students/[studentId]/end/route";
import { PUT as putSession } from "@/app/api/academic/sessions/[sessionId]/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn(), createAuditLog: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const client = {
    session: { findUnique: vi.fn(), update: vi.fn() },
    studentSessionEnrollment: { findUnique: vi.fn(), updateMany: vi.fn() },
    helpRequest: { updateMany: vi.fn() },
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((ops: unknown) => (typeof ops === "function" ? ops(client) : Promise.all(ops as Promise<unknown>[])));
  return { prisma: client };
});

const db = prisma as unknown as {
  session: Record<"findUnique" | "update", Mock>;
  studentSessionEnrollment: Record<"findUnique" | "updateMany", Mock>;
  helpRequest: Record<"updateMany", Mock>;
};
const as = (role: string, id: string, centerId = "c1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId, name: "U" } });
const end = (sessionId = "sess1", studentId = "s1"): Promise<Response> =>
  endStudent(new NextRequest(`http://x/api/academic/sessions/${sessionId}/students/${studentId}/end`, { method: "POST" }), {
    params: Promise.resolve({ sessionId, studentId }),
  });

const SESSION = { id: "sess1", tutorId: "t1", centreId: "c1", status: "LIVE" };
const ENROLMENT = { id: "e1", sessionId: "sess1", studentId: "s1", endedAt: null };

beforeEach(() => {
  vi.clearAllMocks();
  db.session.findUnique.mockResolvedValue(SESSION);
  db.studentSessionEnrollment.findUnique.mockResolvedValue(ENROLMENT);
  db.studentSessionEnrollment.updateMany.mockResolvedValue({ count: 1 });
  db.helpRequest.updateMany.mockResolvedValue({ count: 0 });
});

describe("studentCanWork", () => {
  it("only while the session is live and the student's part has not ended", () => {
    expect(studentCanWork({ status: "LIVE" }, null)).toBe(true);
    expect(studentCanWork({ status: "LIVE" }, new Date())).toBe(false);
    expect(studentCanWork({ status: "SCHEDULED" }, null)).toBe(false);
    expect(studentCanWork({ status: "COMPLETED" }, null)).toBe(false);
  });
});

describe("studentState for an ended student", () => {
  it("reads 'Ended for this student', even with an open help request or unfinished work", () => {
    const now = new Date("2026-12-08T06:00:00Z");
    const s = studentState(
      {
        sessionStart: new Date("2026-12-08T05:00:00Z"),
        current: { kind: "COMPUTER", status: "IN_PROGRESS", plannedMinutes: 10, startedAt: new Date("2026-12-08T05:10:00Z") },
        lastActiveAt: null,
        openHelp: { priority: "HIGH" },
        endedAt: new Date("2026-12-08T05:50:00Z"),
      },
      now,
    );
    expect(s).toEqual({ state: "done", reason: "Ended for this student" });
  });
});

describe("POST …/students/[studentId]/end", () => {
  it("the session's tutor ends one student: endedAt and endedById set once, open help closed, audited", async () => {
    as("TEACHER", "t1");
    const res = await end();
    expect(res.status).toBe(200);
    const call = db.studentSessionEnrollment.updateMany.mock.calls[0][0];
    expect(call.where).toEqual({ id: "e1", endedAt: null });
    expect(call.data).toEqual({ endedAt: expect.any(Date), endedById: "t1" });
    expect(db.helpRequest.updateMany.mock.calls[0][0].where).toMatchObject({ sessionId: "sess1", studentId: "s1" });
    expect(db.helpRequest.updateMany.mock.calls[0][0].data).toMatchObject({ status: "CANCELLED" });
    expect(auditUpdate).toHaveBeenCalledWith("t1", "U", "TEACHER", "StudentSessionEnrollment", "e1", { endedAt: null }, expect.objectContaining({ endedById: "t1" }), "c1", undefined);
    // The session itself stays live for everyone else.
    expect(db.session.update).not.toHaveBeenCalled();
  });

  it("a supervisor of the centre can end a student too", async () => {
    as("CENTER_SUPERVISOR", "sup1");
    expect((await end()).status).toBe(200);
  });

  it("refuses students (even themselves), other tutors and other centres", async () => {
    as("STUDENT", "s1");
    expect((await end()).status).toBe(403);
    as("TEACHER", "t2");
    expect((await end()).status).toBe(403);
    as("CENTER_SUPERVISOR", "sup2", "c2");
    expect((await end()).status).toBe(403);
    as("PARENT", "p1");
    expect((await end()).status).toBe(403);
    expect(db.studentSessionEnrollment.updateMany).not.toHaveBeenCalled();
  });

  it("404 for an unknown session or a student not in it", async () => {
    as("TEACHER", "t1");
    db.session.findUnique.mockResolvedValueOnce(null);
    expect((await end()).status).toBe(404);
    db.studentSessionEnrollment.findUnique.mockResolvedValueOnce(null);
    expect((await end()).status).toBe(404);
  });

  it("409 when the session is not live, or the student has already ended (also a lost race)", async () => {
    as("TEACHER", "t1");
    db.session.findUnique.mockResolvedValueOnce({ ...SESSION, status: "COMPLETED" });
    expect((await end()).status).toBe(409);
    db.studentSessionEnrollment.findUnique.mockResolvedValueOnce({ ...ENROLMENT, endedAt: new Date() });
    expect((await end()).status).toBe(409);
    db.studentSessionEnrollment.updateMany.mockResolvedValueOnce({ count: 0 });
    expect((await end()).status).toBe(409);
    expect(auditUpdate).not.toHaveBeenCalled();
  });
});

describe("End for all", () => {
  it("endOpenEnrolments stamps only enrolments still open, so an earlier end keeps its time", async () => {
    const now = new Date();
    await endOpenEnrolments(["sess1", "sess2"], now, "t1");
    expect(db.studentSessionEnrollment.updateMany.mock.calls[0][0]).toEqual({
      where: { sessionId: { in: ["sess1", "sess2"] }, endedAt: null },
      data: { endedAt: now, endedById: "t1" },
    });
  });
  it("writes nothing for no sessions", async () => {
    await endOpenEnrolments([], new Date(), null);
    expect(db.studentSessionEnrollment.updateMany).not.toHaveBeenCalled();
  });

  it("PUT session → COMPLETED ends every enrolment still open; → CANCELLED does not", async () => {
    as("TEACHER", "t1");
    db.session.findUnique.mockResolvedValue({ ...SESSION, title: "Maths", startTime: new Date(), endTime: null, studentEnrollments: [] });
    db.session.update.mockResolvedValue({ ...SESSION, status: "COMPLETED", title: "Maths" });
    const put = (status: string): Promise<Response> =>
      putSession(new NextRequest("http://x/api/academic/sessions/sess1", { method: "PUT", body: JSON.stringify({ status }) }), {
        params: Promise.resolve({ sessionId: "sess1" }),
      });
    expect((await put("COMPLETED")).status).toBe(200);
    expect(db.studentSessionEnrollment.updateMany.mock.calls[0][0]).toEqual({
      where: { sessionId: { in: ["sess1"] }, endedAt: null },
      data: { endedAt: expect.any(Date), endedById: "t1" },
    });
    vi.clearAllMocks();
    db.session.update.mockResolvedValue({ ...SESSION, status: "CANCELLED", title: "Maths" });
    expect((await put("CANCELLED")).status).toBe(200);
    expect(db.studentSessionEnrollment.updateMany).not.toHaveBeenCalled();
  });
});

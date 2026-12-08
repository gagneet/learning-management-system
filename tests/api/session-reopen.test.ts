// @featuretrace:session-reopen — WF-3c: the tutor (within the reopen window) or a centre leader reopens a session, or one student.
// Layer: test
// Data flow: tests → POST sessions/[sessionId]/reopen → Session COMPLETED → LIVE, StudentSessionEnrollment.endedAt cleared (centre-scoped)
// Related: lib/tutoring/session-end.ts
//          app/api/academic/sessions/[sessionId]/reopen/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { closeSettingsFor } from "@/lib/tutoring/close-settings";
import { reopenCheck, sessionReopenTargets } from "@/lib/tutoring/session-end";
import { POST as reopen } from "@/app/api/academic/sessions/[sessionId]/reopen/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));
vi.mock("@/lib/tutoring/close-settings", () => ({ closeSettingsFor: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const client = {
    session: { findUnique: vi.fn(), updateMany: vi.fn() },
    studentSessionEnrollment: { updateMany: vi.fn() },
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn(client));
  return { prisma: client };
});

const db = prisma as unknown as {
  session: Record<"findUnique" | "updateMany", Mock>;
  studentSessionEnrollment: Record<"updateMany", Mock>;
};
const as = (role: string, id: string, centerId = "c1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId, name: "U" } });
const post = (body: object = {}, sessionId = "sess1"): Promise<Response> =>
  reopen(new NextRequest(`http://x/api/academic/sessions/${sessionId}/reopen`, { method: "POST", body: JSON.stringify(body) }), {
    params: Promise.resolve({ sessionId }),
  });

const NOW = new Date("2026-12-08T06:00:00Z");
const ago = (min: number): Date => new Date(NOW.getTime() - min * 60_000);
type Enrol = { id: string; studentId: string; endedAt: Date | null; wrapUpAt: Date | null };
const session = (status: string, enrolments: Enrol[], endTime: Date | null = new Date(NOW.getTime() + 30 * 60_000)) => ({
  id: "sess1",
  tutorId: "t1",
  centreId: "c1",
  status,
  startTime: ago(60),
  endTime,
  duration: null,
  studentEnrollments: enrolments,
});
const E1: Enrol = { id: "e1", studentId: "s1", endedAt: ago(2), wrapUpAt: null };
const E2: Enrol = { id: "e2", studentId: "s2", endedAt: ago(2), wrapUpAt: null };
const EARLIER: Enrol = { id: "e3", studentId: "s3", endedAt: ago(20), wrapUpAt: null };

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  as("TEACHER", "t1");
  (closeSettingsFor as Mock).mockResolvedValue({ reopenMinutes: 5, wrapUpDays: 7 });
  db.session.updateMany.mockResolvedValue({ count: 1 });
  db.studentSessionEnrollment.updateMany.mockResolvedValue({ count: 1 });
});
afterEach(() => vi.useRealTimers());

describe("reopenCheck", () => {
  it("open until exactly the window's end, then closed; no limit for a leader (minutes null)", () => {
    expect(reopenCheck(ago(5), null, 5, NOW)).toMatchObject({ ok: false });
    expect(reopenCheck(new Date(ago(5).getTime() + 1), null, 5, NOW)).toEqual({ ok: true, until: new Date(NOW.getTime() + 1) });
    expect(reopenCheck(ago(500), null, null, NOW)).toEqual({ ok: true, until: null });
  });
  it("never when not ended or the wrap-up is saved, even for a leader", () => {
    expect(reopenCheck(null, null, null, NOW)).toMatchObject({ ok: false });
    expect(reopenCheck(ago(1), ago(0), null, NOW)).toMatchObject({ ok: false });
  });
});

describe("sessionReopenTargets", () => {
  it("the students ended at the latest end, not those ended earlier one by one or already wrapped up", () => {
    const wrapped = { ...E2, id: "e4", wrapUpAt: ago(1) };
    expect(sessionReopenTargets([E1, wrapped, EARLIER, { ...E2, endedAt: null }])).toEqual({ latest: E1.endedAt, ids: ["e1"] });
    expect(sessionReopenTargets([])).toEqual({ latest: null, ids: [] });
  });
});

describe("POST /api/academic/sessions/[sessionId]/reopen: one student", () => {
  it("the tutor reopens one student within the window; the others stay ended; audited", async () => {
    db.session.findUnique.mockResolvedValue(session("LIVE", [E1, E2]));
    const res = await post({ studentId: "s1" });
    expect(res.status).toBe(200);
    expect(db.studentSessionEnrollment.updateMany).toHaveBeenCalledWith({
      where: { id: "e1", endedAt: E1.endedAt, wrapUpAt: null },
      data: { endedAt: null, endedById: null },
    });
    expect(db.session.updateMany).not.toHaveBeenCalled();
    expect(auditUpdate).toHaveBeenCalledWith("t1", "U", "TEACHER", "StudentSessionEnrollment", "e1", { endedAt: E1.endedAt }, { endedAt: null }, "c1", undefined);
  });

  it("409 after the window for the tutor (centre override of 1 minute); a supervisor may still", async () => {
    (closeSettingsFor as Mock).mockResolvedValue({ reopenMinutes: 1, wrapUpDays: 7 });
    db.session.findUnique.mockResolvedValue(session("LIVE", [E1]));
    expect((await post({ studentId: "s1" })).status).toBe(409);
    as("CENTER_SUPERVISOR", "sup1");
    expect((await post({ studentId: "s1" })).status).toBe(200);
  });

  it("409 when the wrap-up is saved, the student has not ended, the session is not live, or the enrolment changed meanwhile", async () => {
    db.session.findUnique.mockResolvedValue(session("LIVE", [{ ...E1, wrapUpAt: ago(1) }]));
    expect((await post({ studentId: "s1" })).status).toBe(409);
    db.session.findUnique.mockResolvedValue(session("LIVE", [{ ...E1, endedAt: null }]));
    expect((await post({ studentId: "s1" })).status).toBe(409);
    db.session.findUnique.mockResolvedValue(session("COMPLETED", [E1]));
    expect((await post({ studentId: "s1" })).status).toBe(409);
    db.session.findUnique.mockResolvedValue(session("LIVE", [E1]));
    db.studentSessionEnrollment.updateMany.mockResolvedValue({ count: 0 });
    expect((await post({ studentId: "s1" })).status).toBe(409);
    expect(auditUpdate).not.toHaveBeenCalled();
  });

  it("404 for a student not in the session", async () => {
    db.session.findUnique.mockResolvedValue(session("LIVE", [E1]));
    expect((await post({ studentId: "nobody" })).status).toBe(404);
  });
});

describe("POST /api/academic/sessions/[sessionId]/reopen: the session", () => {
  it("COMPLETED → LIVE; the students ended at its end come back, one ended earlier stays ended; audited", async () => {
    db.session.findUnique.mockResolvedValue(session("COMPLETED", [E1, E2, EARLIER]));
    const res = await post();
    expect(res.status).toBe(200);
    expect(db.session.updateMany).toHaveBeenCalledWith({ where: { id: "sess1", status: "COMPLETED" }, data: { status: "LIVE" } });
    expect(db.studentSessionEnrollment.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["e1", "e2"] }, endedAt: E1.endedAt, wrapUpAt: null },
      data: { endedAt: null, endedById: null },
    });
    expect(auditUpdate).toHaveBeenCalledWith(
      "t1", "U", "TEACHER", "Session", "sess1",
      expect.objectContaining({ status: "COMPLETED" }),
      expect.objectContaining({ status: "LIVE", reopened: ["e1", "e2"] }),
      "c1", undefined,
    );
  });

  it("after the expiry job closed it (planned end passed), endTime moves to now so it is not closed again at once", async () => {
    db.session.findUnique.mockResolvedValue(session("COMPLETED", [E1], ago(20)));
    as("CENTER_ADMIN", "a1");
    expect((await post()).status).toBe(200);
    expect(db.session.updateMany).toHaveBeenCalledWith({ where: { id: "sess1", status: "COMPLETED" }, data: { status: "LIVE", endTime: NOW } });
  });

  it("409 for the tutor after the window, when every student is wrapped up, when it is not Completed, or on a lost race", async () => {
    db.session.findUnique.mockResolvedValue(session("COMPLETED", [{ ...E1, endedAt: ago(6) }]));
    expect((await post()).status).toBe(409);
    db.session.findUnique.mockResolvedValue(session("COMPLETED", [{ ...E1, wrapUpAt: ago(1) }]));
    expect((await post()).status).toBe(409);
    db.session.findUnique.mockResolvedValue(session("LIVE", [E1]));
    expect((await post()).status).toBe(409);
    db.session.findUnique.mockResolvedValue(session("CANCELLED", [E1]));
    expect((await post()).status).toBe(409);
    db.session.findUnique.mockResolvedValue(session("COMPLETED", [E1]));
    db.session.updateMany.mockResolvedValue({ count: 0 });
    expect((await post()).status).toBe(409);
    expect(auditUpdate).not.toHaveBeenCalled();
  });
});

describe("POST /api/academic/sessions/[sessionId]/reopen: who", () => {
  it("refuses students (themselves too), parents, other tutors and other centres; 404 unknown session; 400 bad body", async () => {
    db.session.findUnique.mockResolvedValue(session("COMPLETED", [E1]));
    as("STUDENT", "s1");
    expect((await post({ studentId: "s1" })).status).toBe(403);
    as("PARENT", "p1");
    expect((await post()).status).toBe(403);
    as("TEACHER", "t2");
    expect((await post()).status).toBe(403);
    as("CENTER_SUPERVISOR", "sup2", "c2");
    expect((await post()).status).toBe(403);
    expect(db.session.updateMany).not.toHaveBeenCalled();
    as("TEACHER", "t1");
    db.session.findUnique.mockResolvedValue(null);
    expect((await post()).status).toBe(404);
    db.session.findUnique.mockResolvedValue(session("COMPLETED", [E1]));
    expect((await post({ studentId: 7 })).status).toBe(400);
    (auth as Mock).mockResolvedValue(null);
    expect((await post()).status).toBe(401);
  });
});

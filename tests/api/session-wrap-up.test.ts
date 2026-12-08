// @featuretrace:session-wrap-up — WF-3b: after a session ends, the tutor confirms each student's register, outcome per lesson and a note for the family.
// Layer: test
// Data flow: tests → lib/tutoring/wrap-up.ts rules, POST /api/academic/sessions/[sessionId]/wrap-up, run-sheet checks (centre-scoped)
// Related: lib/tutoring/wrap-up.ts
//          lib/tutoring/wrap-up-load.ts
//          app/api/academic/sessions/[sessionId]/wrap-up/route.ts
//          lib/tutoring/run-sheet.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { lessonGroups, needsWrapUp, scorePercent, suggestOutcome, wrapUpDeadline, type WrapUpItem } from "@/lib/tutoring/wrap-up";
import { centreDay, runSheetChecks, type RunSheetSession } from "@/lib/tutoring/run-sheet";
import { POST as wrapUp } from "@/app/api/academic/sessions/[sessionId]/wrap-up/route";
import { carryAfterWrapUp } from "@/lib/tutoring/carry-over";
import { applyAdvances } from "@/lib/tutoring/outcome-progress";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/tutoring/carry-over", () => ({ carryAfterWrapUp: vi.fn() }));
vi.mock("@/lib/tutoring/outcome-progress", () => ({ applyAdvances: vi.fn().mockResolvedValue([]) }));
vi.mock("@/lib/academic/lesson-progress", () => ({ refreshLessonProgress: vi.fn() }));
vi.mock("@/lib/tutoring/session-report-db", () => ({
  releasedEnrolments: vi.fn().mockResolvedValue(new Set()),
  saveReports: vi.fn().mockResolvedValue([]),
  notifyReleased: vi.fn(),
  ReportReleasedError: class extends Error {},
}));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));
vi.mock("@/lib/tutoring/mastery-rules-db", () => ({
  masteryRulesFor: vi.fn(async (_c: string, ids: string[]) => new Map(ids.map((id) => [id, { passMark: 80, timeFactor: 1.5 }]))),
}));
vi.mock("@/lib/tutoring/close-settings", () => ({ closeSettingsFor: vi.fn().mockResolvedValue({ reopenMinutes: 5, wrapUpDays: 7 }) }));
vi.mock("@/lib/prisma", () => {
  const client = {
    session: { findUnique: vi.fn() },
    tutorStar: { findMany: vi.fn().mockResolvedValue([]) },
    studentSessionEnrollment: { findMany: vi.fn(), update: vi.fn() },
    attendanceRecord: { findMany: vi.fn() },
    sessionOutcome: { deleteMany: vi.fn(), createMany: vi.fn() },
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((ops: unknown) => (typeof ops === "function" ? ops(client) : Promise.all(ops as Promise<unknown>[])));
  return { prisma: client };
});

const db = prisma as unknown as {
  session: Record<"findUnique", Mock>;
  studentSessionEnrollment: Record<"findMany" | "update", Mock>;
  attendanceRecord: Record<"findMany", Mock>;
  sessionOutcome: Record<"deleteMany" | "createMany", Mock>;
  $transaction: Mock;
};

const MIN = 60_000;
const T0 = new Date("2026-12-08T05:00:00Z");
const at = (m: number) => new Date(T0.getTime() + m * MIN);
const item = (over: Partial<WrapUpItem> = {}): WrapUpItem => ({
  id: "i1", kind: "COMPUTER", status: "DONE", title: "Fractions practice", plannedMinutes: 20, startedAt: at(0), completedAt: at(20),
  exerciseId: "x1", ageLessonId: "L1", ageLesson: { title: "Fractions", lessonNumber: 4 }, unmarkedPaper: 0, ...over,
});
const graded = (score: number, maxScore = 10, exerciseId = "x1") => ({ exerciseId, score, maxScore, status: "AUTO_GRADED" as const, submittedAt: at(20) });

describe("suggestOutcome", () => {
  const base = { attended: true, items: [item()], attempts: [graded(9)] };

  it("Advance when the score is at the pass mark and the time within 1.5× planned", () => {
    expect(suggestOutcome(base)).toBe("ADVANCE");
    expect(suggestOutcome({ ...base, attempts: [graded(8)] })).toBe("ADVANCE");
  });

  it("Repeat below the pass mark, or when it took too long", () => {
    expect(suggestOutcome({ ...base, attempts: [graded(7)] })).toBe("REPEAT");
    expect(suggestOutcome({ ...base, items: [item({ completedAt: at(31) })] })).toBe("REPEAT");
  });

  it("Continue when work is still to do; Not assessed when absent or tutor-led only", () => {
    expect(suggestOutcome({ ...base, items: [item(), item({ id: "i2", status: "TODO", exerciseId: "x2" })] })).toBe("CONTINUE");
    expect(suggestOutcome({ ...base, attended: false })).toBe("NOT_ASSESSED");
    expect(suggestOutcome({ attended: true, items: [item({ kind: "TUTOR_LED", exerciseId: null })], attempts: [] })).toBe("NOT_ASSESSED");
    expect(suggestOutcome({ attended: true, items: [], attempts: [] })).toBe("NOT_ASSESSED");
  });

  it("no suggestion while paper or a submitted attempt waits for marking", () => {
    expect(suggestOutcome({ ...base, items: [item(), item({ id: "i2", kind: "WRITTEN", exerciseId: null, unmarkedPaper: 1 })] })).toBeNull();
    expect(suggestOutcome({ ...base, attempts: [{ ...graded(9), status: "SUBMITTED", score: null }] })).toBeNull();
  });

  it("uses each exercise's latest graded attempt", () => {
    const first = { ...graded(3), submittedAt: at(10) };
    expect(scorePercent([item()], [first, graded(9)])).toBe(90);
    expect(scorePercent([item()], [])).toBeNull();
  });
});

describe("lessonGroups, deadline, needsWrapUp", () => {
  it("groups plan items by level lesson; work without one is a single group", () => {
    const g = lessonGroups([item(), item({ id: "i2", ageLessonId: null, ageLesson: null, title: "Reading" }), item({ id: "i3" })]);
    expect(g.map((x) => [x.ageLessonId, x.items.length])).toEqual([["L1", 2], [null, 1]]);
    expect(g[0].title).toBe("Lesson 4: Fractions");
    expect(lessonGroups([])).toEqual([{ ageLessonId: null, title: "This session", items: [] }]);
  });

  it("the deadline is the session's end plus the wrap-up days", () => {
    expect(wrapUpDeadline({ startTime: T0, endTime: at(60), duration: null }, 7).getTime()).toBe(at(60).getTime() + 7 * 24 * 60 * MIN);
  });

  it("outstanding once the session or the student's part has ended, until saved", () => {
    expect(needsWrapUp("COMPLETED", null, null)).toBe(true);
    expect(needsWrapUp("LIVE", at(10), null)).toBe(true);
    expect(needsWrapUp("LIVE", null, null)).toBe(false);
    expect(needsWrapUp("COMPLETED", null, at(70))).toBe(false);
    expect(needsWrapUp("CANCELLED", null, null)).toBe(false);
  });
});

// ─── route ──────────────────────────────────────────────────────────────────────
const as = (role: string, id = "t1", centerId = "c1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId, name: "U" } });
const post = (body: unknown, sessionId = "sess1"): Promise<Response> =>
  wrapUp(new NextRequest(`http://x/api/academic/sessions/${sessionId}/wrap-up`, { method: "POST", body: JSON.stringify(body) }), {
    params: Promise.resolve({ sessionId }),
  });
const SESSION = { centre: { settings: null }, id: "sess1", tutorId: "t1", centreId: "c1", status: "COMPLETED", startTime: T0, endTime: at(60), duration: 60 };
const ENROLMENT = {
  id: "e1", studentId: "s1", endedAt: null, joinedAt: at(1), wrapUpAt: null, familyNote: null,
  student: { name: "Ava" },
  planItems: [{ ...item(), paperWork: [] }],
  exerciseAttempts: [graded(9)],
  outcomes: [],
};
const BODY = { students: [{ studentId: "s1", familyNote: "Great work on fractions.", outcomes: [{ ageLessonId: "L1", outcome: "ADVANCE" }] }] };

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(at(90));
  db.session.findUnique.mockResolvedValue(SESSION);
  db.studentSessionEnrollment.findMany.mockResolvedValue([ENROLMENT]);
  db.attendanceRecord.findMany.mockResolvedValue([{ studentId: "s1", status: "PRESENT" }]);
});
afterEach(() => vi.useRealTimers());

describe("POST wrap-up", () => {
  it("the session's tutor saves it: outcomes replaced with the server's suggestion, the student's part closed, audited", async () => {
    as("TEACHER");
    const res = await post(BODY);
    expect(res.status).toBe(200);
    expect(db.$transaction).toHaveBeenCalled();
    expect(db.sessionOutcome.deleteMany).toHaveBeenCalledWith({ where: { enrollmentId: { in: ["e1"] } } });
    expect(db.sessionOutcome.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ enrollmentId: "e1", centreId: "c1", ageLessonId: "L1", outcome: "ADVANCE", suggested: "ADVANCE", reason: null, decidedById: "t1" })],
    });
    expect(db.studentSessionEnrollment.update).toHaveBeenCalledWith({
      where: { id: "e1" },
      data: { wrapUpAt: new Date(at(90)), wrapUpById: "t1", familyNote: "Great work on fractions." },
    });
    // WF-3e: Advance moves the placement, judged against what was saved before (nothing yet).
    expect(applyAdvances).toHaveBeenCalledWith(db, {
      centreId: "c1", sessionId: expect.any(String), now: new Date(at(90)), byId: "t1",
      changes: [{ studentId: "s1", ageLessonId: "L1", before: null, after: "ADVANCE" }],
    });
    // WF-3d: in the same transaction, Continue work goes to the student's next booked plan.
    expect(carryAfterWrapUp).toHaveBeenCalledWith(db, {
      centreId: "c1",
      now: new Date(at(90)),
      students: [expect.objectContaining({ enrollmentId: "e1", studentId: "s1" })],
    });
    expect(auditUpdate).toHaveBeenCalled();
  });

  it("another tutor, a student or a parent cannot", async () => {
    for (const [role, id] of [["TEACHER", "t2"], ["STUDENT", "s1"], ["PARENT", "p1"]]) {
      as(role, id);
      expect((await post(BODY)).status).toBe(403);
    }
    expect(db.sessionOutcome.createMany).not.toHaveBeenCalled();
  });

  it("a leader from another centre gets 404", async () => {
    as("CENTER_SUPERVISOR", "sup", "c2");
    expect((await post(BODY)).status).toBe(404);
  });

  it("409 while the session is live and the student's part has not ended", async () => {
    as("TEACHER");
    db.session.findUnique.mockResolvedValue({ ...SESSION, status: "LIVE" });
    expect((await post(BODY)).status).toBe(409);
  });

  it("edge: a student ended early can be wrapped up while the others keep working", async () => {
    as("TEACHER");
    db.session.findUnique.mockResolvedValue({ ...SESSION, status: "LIVE" });
    db.studentSessionEnrollment.findMany.mockResolvedValue([{ ...ENROLMENT, endedAt: at(30) }]);
    expect((await post(BODY)).status).toBe(200);
  });

  it("409 when the register is not marked", async () => {
    as("TEACHER");
    db.attendanceRecord.findMany.mockResolvedValue([{ studentId: "s1", status: "PENDING" }]);
    const res = await post(BODY);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/register/i);
  });

  it("400: Repeat without a reason, a lesson not in the plan, a lesson left out, a student not booked", async () => {
    as("TEACHER");
    const one = (s: Record<string, unknown>) => ({ students: [{ ...BODY.students[0], ...s }] });
    expect((await post(one({ outcomes: [{ ageLessonId: "L1", outcome: "REPEAT" }] }))).status).toBe(400);
    expect((await post(one({ outcomes: [{ ageLessonId: "L9", outcome: "ADVANCE" }] }))).status).toBe(400);
    expect((await post(one({ outcomes: [] }))).status).toBe(400);
    expect((await post(one({ outcomes: [{ ageLessonId: "L1", outcome: "MAYBE" }] }))).status).toBe(400);
    expect((await post(one({ studentId: "s9" }))).status).toBe(400);
    expect((await post({ students: [] })).status).toBe(400);
    expect(db.sessionOutcome.createMany).not.toHaveBeenCalled();
  });

  it("a body that isn't JSON is a 400, not a 500", async () => {
    as("TEACHER");
    const res = await wrapUp(new NextRequest("http://x/api/academic/sessions/sess1/wrap-up", { method: "POST", body: "{nope" }), { params: Promise.resolve({ sessionId: "sess1" }) });
    expect(res.status).toBe(400);
  });

  it("Repeat with a reason is kept", async () => {
    as("TEACHER");
    await post({ students: [{ studentId: "s1", outcomes: [{ ageLessonId: "L1", outcome: "REPEAT", reason: "  Guessed the last three  " }] }] });
    expect(db.sessionOutcome.createMany).toHaveBeenCalledWith({ data: [expect.objectContaining({ outcome: "REPEAT", reason: "Guessed the last three" })] });
  });

  it("the tutor cannot save after the expiry; a centre leader still can", async () => {
    vi.setSystemTime(at(60 + 7 * 24 * 60 + 1));
    as("TEACHER");
    const late = await post(BODY);
    expect(late.status).toBe(409);
    expect((await late.json()).error).toMatch(/supervisor/i);
    as("CENTER_SUPERVISOR", "sup");
    expect((await post(BODY)).status).toBe(200);
  });

  it("edge: an absent student is Not assessed whatever their attempts say", async () => {
    as("TEACHER");
    db.attendanceRecord.findMany.mockResolvedValue([{ studentId: "s1", status: "ABSENT" }]);
    await post({ students: [{ studentId: "s1", outcomes: [{ ageLessonId: "L1", outcome: "NOT_ASSESSED" }] }] });
    expect(db.sessionOutcome.createMany).toHaveBeenCalledWith({ data: [expect.objectContaining({ suggested: "NOT_ASSESSED" })] });
  });
});

// ─── run-sheet ──────────────────────────────────────────────────────────────────
describe("run-sheet: wrap-up outstanding", () => {
  const sheet = (wrapUpAt: Date | null, status: RunSheetSession["status"] = "COMPLETED"): RunSheetSession => ({
    id: "sess1", title: "Maths", status, sessionMode: "PHYSICAL", physicalLocation: null, meetingLink: null,
    startTime: T0, endTime: at(60), duration: 60, maxStudents: 5, tutor: { id: "t1", name: "T" },
    studentEnrollments: [{ id: "e1", student: { id: "s1", name: "Ava" }, planItems: [], _count: { paperWork: 0 }, endedAt: null, wrapUpAt }],
    attendanceRecords: [{ studentId: "s1", status: "PRESENT" }],
  });

  it("after a completed session the run-sheet asks for the wrap-up until it is saved", () => {
    expect(runSheetChecks(sheet(null), new Set(), at(90)).find((c) => c.key === "wrapup")).toMatchObject({ tone: "warn", label: "Wrap-up: 1 outstanding", href: "/dashboard/tutor/attendance/sess1" });
    expect(runSheetChecks(sheet(at(80)), new Set(), at(90)).find((c) => c.key === "wrapup")).toMatchObject({ tone: "ok", label: "Wrap-up done" });
    expect(runSheetChecks(sheet(null, "CANCELLED"), new Set(), at(90))).toEqual([]);
  });

  it("Today in the centre counts sessions with a wrap-up outstanding", () => {
    expect(centreDay([sheet(null), { ...sheet(at(80)), id: "sess2" }], at(90)).wrapUpsOpen).toBe(1);
  });
});

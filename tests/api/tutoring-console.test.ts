// @featuretrace:tutoring-console — TC-7 rules: each student's need state, need ranking, tutor-visit tracking.
// Layer: test
// Data flow: tests → lib/tutoring/console.ts, POST /api/academic/sessions/[sessionId]/visits (centre-scoped)
// Related: lib/tutoring/console.ts
//          app/api/academic/sessions/[sessionId]/visits/route.ts
import type { Mock } from "vitest";
import { arrivedAfterAbsent, minutesSince, sortByNeed, studentState, type StateInput } from "@/lib/tutoring/console";

const start = new Date("2026-12-01T05:00:00Z");
const at = (min: number): Date => new Date(start.getTime() + min * 60_000);
const base: StateInput = {
  sessionStart: start,
  current: { kind: "COMPUTER", status: "IN_PROGRESS", startMinute: 0, plannedMinutes: 20, startedAt: at(0) },
  lastActiveAt: at(10),
  openHelp: null,
};

describe("studentState", () => {
  it("is help for an URGENT or HIGH help request, whatever else is going on", () => {
    expect(studentState({ ...base, openHelp: { priority: "HIGH" } }, at(10)).state).toBe("help");
    expect(studentState({ ...base, current: null, openHelp: { priority: "URGENT" } }, at(10)).state).toBe("help");
  });

  it("outside a live session nobody is Working or Idle: the tile says where the session is", () => {
    expect(studentState({ ...base, sessionStatus: "SCHEDULED" }, at(-5))).toEqual({ state: "on_track", reason: "Session not started" });
    // Long after the end, with no heartbeat: still not Idle.
    expect(studentState({ ...base, lastActiveAt: null, sessionStatus: "COMPLETED" }, at(300))).toEqual({ state: "on_track", reason: "Session ended, plan not finished" });
    expect(studentState({ ...base, current: null, sessionStatus: "COMPLETED" }, at(300)).state).toBe("done");
    // Edge: LIVE given explicitly behaves as before.
    expect(studentState({ ...base, lastActiveAt: at(7), sessionStatus: "LIVE" }, at(10)).state).toBe("idle");
  });

  it("is done when nothing is left in the plan", () => {
    expect(studentState({ ...base, current: null }, at(50)).state).toBe("done");
  });

  it("is idle when computer work is in progress but the student has gone quiet for over 2 minutes", () => {
    expect(studentState({ ...base, lastActiveAt: at(7) }, at(10)).state).toBe("idle");
    expect(studentState({ ...base, lastActiveAt: null }, at(10)).state).toBe("idle");
    expect(studentState({ ...base, lastActiveAt: at(9) }, at(10)).state).toBe("on_track");
  });

  it("gives computer work that has just started the idle grace period, even with no or an older heartbeat", () => {
    const justStarted = { ...base, current: { ...base.current!, startedAt: at(9) } };
    expect(studentState({ ...justStarted, lastActiveAt: null }, at(10)).state).toBe("on_track");
    expect(studentState({ ...justStarted, lastActiveAt: at(1) }, at(10)).state).toBe("on_track");
    expect(studentState({ ...justStarted, lastActiveAt: null }, at(12)).state).toBe("idle");
  });

  it("is idle when the student hasn't started their own work 3 minutes after it was due", () => {
    const todo = { ...base, current: { kind: "WRITTEN" as const, status: "TODO" as const, startMinute: 20, plannedMinutes: 20, startedAt: null } };
    expect(studentState(todo, at(22)).state).toBe("on_track");
    expect(studentState(todo, at(24)).state).toBe("idle");
  });

  it("never calls a student idle for waiting on the tutor", () => {
    const waiting = { ...base, current: { kind: "TUTOR_LED" as const, status: "TODO" as const, startMinute: 0, plannedMinutes: 15, startedAt: null } };
    expect(studentState(waiting, at(30)).state).toBe("on_track");
  });

  it("is stuck when an item runs 50% over its planned time, or the student asked for routine help", () => {
    expect(studentState({ ...base, lastActiveAt: at(31) }, at(31)).state).toBe("stuck");
    expect(studentState({ ...base, lastActiveAt: at(29) }, at(29)).state).toBe("on_track");
    expect(studentState({ ...base, openHelp: { priority: "MEDIUM" } }, at(10)).state).toBe("stuck");
  });
});

describe("sortByNeed", () => {
  const tile = (id: string, state: ReturnType<typeof studentState>["state"], lastVisitAt: Date | null, priority?: string) => ({
    id,
    state,
    lastVisitAt,
    helpPriority: priority ?? null,
  });

  it("orders help > idle > stuck > on track > done", () => {
    const sorted = sortByNeed([tile("d", "done", null), tile("o", "on_track", null), tile("s", "stuck", null), tile("i", "idle", null), tile("h", "help", null, "HIGH")]);
    expect(sorted.map((t) => t.id)).toEqual(["h", "i", "s", "o", "d"]);
  });

  it("puts URGENT help before HIGH, and within a state the student not visited longest first", () => {
    const sorted = sortByNeed([
      tile("h1", "help", null, "HIGH"),
      tile("h2", "help", null, "URGENT"),
      tile("a", "on_track", at(20)),
      tile("b", "on_track", at(5)),
      tile("c", "on_track", null),
    ]);
    expect(sorted.map((t) => t.id)).toEqual(["h2", "h1", "c", "b", "a"]);
  });
});

it("minutesSince rounds down and is null without a time", () => {
  expect(minutesSince(at(3), at(10))).toBe(7);
  expect(minutesSince(null, at(10))).toBeNull();
});

// ── Console loader and visit route ─────────────────────────────────────────────────────────
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    session: { findUnique: vi.fn() },
    studentSessionEnrollment: { findUnique: vi.fn() },
    activityLog: { createMany: vi.fn() },
  },
}));
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canRunConsole } from "@/lib/tutoring/console";
import { POST as recordVisit } from "@/app/api/academic/sessions/[sessionId]/visits/route";
import { NextRequest } from "next/server";

const db = prisma as unknown as {
  session: { findUnique: Mock };
  studentSessionEnrollment: { findUnique: Mock };
  activityLog: { createMany: Mock };
};
const as = (role: string, id = "t1", centerId = "c1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId, name: "T" } });
const visit = (body: object) =>
  recordVisit(new NextRequest("http://x/api/academic/sessions/sess1/visits", { method: "POST", body: JSON.stringify(body) }), {
    params: Promise.resolve({ sessionId: "sess1" }),
  });

describe("canRunConsole", () => {
  const s = { tutorId: "t1", centreId: "c1" };
  it("lets the session's tutor and centre leaders in, nobody else", () => {
    expect(canRunConsole({ id: "t1", role: "TEACHER", centerId: "c1" }, s)).toBe(true);
    expect(canRunConsole({ id: "t2", role: "TEACHER", centerId: "c1" }, s)).toBe(false);
    expect(canRunConsole({ id: "a", role: "CENTER_SUPERVISOR", centerId: "c1" }, s)).toBe(true);
    expect(canRunConsole({ id: "a", role: "CENTER_ADMIN", centerId: "c2" }, s)).toBe(false);
    expect(canRunConsole({ id: "a", role: "SUPER_ADMIN", centerId: null }, s)).toBe(true);
    expect(canRunConsole({ id: "s", role: "STUDENT", centerId: "c1" }, s)).toBe(false);
  });
});

describe("POST /api/academic/sessions/[sessionId]/visits", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.session.findUnique.mockResolvedValue({ id: "sess1", tutorId: "t1", centreId: "c1" });
    db.studentSessionEnrollment.findUnique.mockResolvedValue({ id: "e1", sessionId: "sess1", studentId: "s1", centreId: "c1" });
    db.activityLog.createMany.mockResolvedValue({ count: 1 });
  });

  it("records a TUTOR_VISIT in the student's work record", async () => {
    as("TEACHER");
    const res = await visit({ enrollmentId: "e1" });
    expect(res.status).toBe(201);
    const row = db.activityLog.createMany.mock.calls[0][0].data[0];
    expect(row).toMatchObject({ enrollmentId: "e1", activityType: "TUTOR_VISIT", studentId: "s1", centreId: "c1" });
    expect(row.details).toMatchObject({ tutorId: "t1" });
  });

  it("refuses another tutor's session and enrolments from another session", async () => {
    as("TEACHER", "t2");
    expect((await visit({ enrollmentId: "e1" })).status).toBe(404);
    as("TEACHER");
    db.studentSessionEnrollment.findUnique.mockResolvedValue({ id: "e9", sessionId: "other", studentId: "s9", centreId: "c1" });
    expect((await visit({ enrollmentId: "e9" })).status).toBe(404);
    expect(db.activityLog.createMany).not.toHaveBeenCalled();
  });

  it("requires an enrollmentId", async () => {
    as("TEACHER");
    expect((await visit({})).status).toBe(400);
  });
});

describe("arrivedAfterAbsent (WF-6)", () => {
  const marked = at(3);
  it("positive: marked Absent, then active in the session", () => {
    expect(arrivedAfterAbsent({ status: "ABSENT", markedAt: marked }, at(4))).toBe(true);
  });
  it("negative: no activity since the mark, not absent, or not marked", () => {
    expect(arrivedAfterAbsent({ status: "ABSENT", markedAt: marked }, at(2))).toBe(false);
    expect(arrivedAfterAbsent({ status: "ABSENT", markedAt: marked }, null)).toBe(false);
    expect(arrivedAfterAbsent({ status: "EXCUSED", markedAt: marked }, at(9))).toBe(false);
    expect(arrivedAfterAbsent({ status: "PRESENT", markedAt: marked }, at(9))).toBe(false);
    expect(arrivedAfterAbsent(null, at(9))).toBe(false);
  });
  it("edge: an absence reported before the session (no mark time) is not an arrival until the register is taken", () => {
    expect(arrivedAfterAbsent({ status: "ABSENT", markedAt: null }, at(9))).toBe(false);
  });
});

// @featuretrace:booking-conflicts — WF-10b: a class schedule and a room change are checked for clashes too.
// Layer: test
// Data flow: tests → POST classes/[id]/schedule (bookingsFor + conflictsWithAny over every occurrence, one transaction),
//            PATCH sessions/[sessionId]/mode (room only) → 409 or write (centre-scoped)
// Related: lib/tutoring/booking-conflicts.ts
//          app/api/academic/classes/[id]/schedule/route.ts
//          app/api/academic/sessions/[sessionId]/mode/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditCreate, auditUpdate } from "@/lib/audit";
import { zonedTimeToUtc } from "@/lib/academic/timezone";
import { conflictsWithAny, type Booking } from "@/lib/tutoring/booking-conflicts";
import { POST as addRule } from "@/app/api/academic/classes/[id]/schedule/route";
import { PATCH as patchMode } from "@/app/api/academic/sessions/[sessionId]/mode/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const client = {
    session: { findUnique: vi.fn(), findMany: vi.fn(), createMany: vi.fn(), update: vi.fn() },
    classCohort: { findUnique: vi.fn() },
    classMembership: { findMany: vi.fn() },
    classScheduleRule: { create: vi.fn() },
    center: { findUnique: vi.fn() },
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((fn: (tx: typeof client) => unknown) => fn(client));
  return { prisma: client };
});

type Model = Record<string, Mock>;
const db = prisma as unknown as Record<"session" | "classCohort" | "classMembership" | "classScheduleRule" | "center", Model>;
const asUser = (role: string, id: string, centerId = "c1") =>
  (auth as Mock).mockResolvedValue({ user: { id, role, centerId, name: "Test User" } });
const req = (url: string, method: string, body: unknown): NextRequest =>
  new NextRequest(`http://localhost${url}`, { method, body: JSON.stringify(body) });

const TZ = "Australia/Sydney";
/** 4:30 pm Sydney on a day of October 2026 (the clocks go forward on Sun 4 Oct). */
const oct = (day: number, h = 16, m = 30) => zonedTimeToUtc(2026, 9, day, h, m, TZ);

const row = (over: Record<string, unknown> = {}) => ({
  id: "other",
  title: "Programming Workshop",
  status: "SCHEDULED",
  startTime: oct(16),
  endTime: oct(16, 17, 30),
  duration: 60,
  tutorId: "t1",
  sessionMode: "ONLINE",
  physicalLocation: null,
  studentEnrollments: [],
  ...over,
});

/** Conflict rows for the check; `existing` for the generator's same-class duplicate guard (where.classId). */
function sessions(conflictRows: unknown[], existing: { startTime: Date }[] = []) {
  db.session.findMany.mockImplementation(({ where }: { where: { classId?: string } }) =>
    Promise.resolve(where.classId ? existing : conflictRows),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  db.center.findUnique.mockResolvedValue({ timezone: TZ, settings: null });
  sessions([]);
});

describe("conflictsWithAny (pure)", () => {
  const b = (over: Partial<Booking>): Booking => ({
    id: "b", title: "Other", status: "SCHEDULED", startTime: oct(9), endTime: oct(9, 17, 30), tutorId: "t1",
    sessionMode: "ONLINE", physicalLocation: null, students: [], ...over,
  });
  it("collects the clash of each slot; back-to-back is fine", () => {
    const slots = [2, 9, 16].map((d) => ({ start: oct(d), end: oct(d, 17, 30), tutorId: "t1" }));
    const c = conflictsWithAny(slots, [b({ id: "x9" }), b({ id: "after16", startTime: oct(16, 17, 30), endTime: oct(16, 18, 30) })]);
    expect(c.tutor.map((x) => x.sessionId)).toEqual(["x9"]);
  });
  it("names a booking once even when it overlaps two occurrences (review on #116)", () => {
    const late = (d: number) => ({ start: oct(d, 23, 0), end: oct(d + 1, 1, 0), tutorId: "t1", studentIds: ["s1"] });
    const across = b({ id: "x", startTime: oct(3, 0, 30), endTime: oct(3, 23, 30), students: [{ id: "s1", name: "Jane" }] });
    const c = conflictsWithAny([late(2), late(3)], [across]);
    expect(c.tutor).toHaveLength(1);
    expect(c.students).toHaveLength(1);
  });
});

describe("POST /api/academic/classes/[id]/schedule — conflicts (SCH-4)", () => {
  // Fridays from 2 Oct for 3 weeks: 2, 9 and 16 Oct, 4:30–5:30 pm Sydney.
  const body = { startDate: "2026-10-02", endDate: "2026-10-17", daysOfWeek: [5], startTime: "16:30", durationMin: 60, timezone: TZ };
  const post = (b: unknown) => addRule(req("/api/academic/classes/k1/schedule", "POST", b), { params: Promise.resolve({ id: "k1" }) });

  beforeEach(() => {
    asUser("CENTER_ADMIN", "a1");
    db.classCohort.findUnique.mockResolvedValue({ centreId: "c1", teacherId: "t1", name: "Maths Years 3–5" });
    db.classMembership.findMany.mockResolvedValue([{ studentId: "st1" }]);
    db.classScheduleRule.create.mockResolvedValue({ id: "r1", recurrence: "WEEKLY" });
    db.session.createMany.mockResolvedValue({ count: 3 });
  });

  it("creates the rule and every occurrence at 4:30 pm local across the DST change", async () => {
    const res = await post(body);
    expect(res.status).toBe(201);
    const data = db.session.createMany.mock.calls[0][0].data as { startTime: Date; tutorId: string; centreId: string }[];
    expect(data.map((s) => s.startTime)).toEqual([oct(2), oct(9), oct(16)]);
    expect(oct(9).getTime() - oct(2).getTime()).toBe(7 * 86_400_000 - 3_600_000); // the clocks went forward
    expect(data[0]).toMatchObject({ tutorId: "t1", centreId: "c1", classId: "k1" });
  });

  it("asks one centre-scoped question for the tutor and the class's active students over the whole span", async () => {
    await post(body);
    const check = db.session.findMany.mock.calls.map((c) => c[0].where).find((w) => !w.classId);
    expect(check).toMatchObject({ centreId: "c1", status: { not: "CANCELLED" }, startTime: { lt: oct(16, 17, 30) } });
    expect(check.OR).toEqual(
      expect.arrayContaining([{ tutorId: "t1" }, { studentEnrollments: { some: { studentId: { in: ["st1"] } } } }]),
    );
    expect(db.classMembership.findMany.mock.calls[0][0].where).toMatchObject({ classId: "k1", status: "ACTIVE" });
  });

  it("tutor clash on the third week → 409 naming that session; no rule and no sessions written", async () => {
    sessions([row()]);
    const res = await post({ ...body, allowOverlap: true });
    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.canOverride).toBe(false);
    expect(json.error).toContain("Programming Workshop");
    expect(json.error).toContain("16 Oct");
    expect(json.conflicts.tutor).toHaveLength(1);
    expect(db.classScheduleRule.create).not.toHaveBeenCalled();
    expect(db.session.createMany).not.toHaveBeenCalled();
  });

  it("a session back-to-back with an occurrence is fine", async () => {
    sessions([row({ startTime: oct(16, 17, 30), endTime: oct(16, 18, 30) })]);
    expect((await post(body)).status).toBe(201);
  });

  it("student clash → warning; accepted with allowOverlap and recorded in the audit", async () => {
    sessions([row({ tutorId: "t2", studentEnrollments: [{ student: { id: "st1", name: "Jane" } }] })]);
    const warned = await post(body);
    expect(warned.status).toBe(409);
    const json = await warned.json();
    expect(json.canOverride).toBe(true);
    expect(json.warnings[0]).toMatch(/^Jane is also in “Programming Workshop”/);
    expect(db.classScheduleRule.create).not.toHaveBeenCalled();

    const ok = await post({ ...body, allowOverlap: true });
    expect(ok.status).toBe(201);
    expect((await ok.json()).warnings).toEqual([expect.stringMatching(/^Jane is also in/)]);
    expect((auditCreate as Mock).mock.calls[0][5]).toMatchObject({ overlapAccepted: [expect.stringMatching(/^Jane/)] });
  });

  it("an occurrence the class already has is skipped, not refused as a clash with itself", async () => {
    sessions([row({ id: "own", title: "Maths Years 3–5 - Session", startTime: oct(9), endTime: oct(9, 17, 30) })], [{ startTime: oct(9) }]);
    const res = await post(body);
    expect(res.status).toBe(201);
    const data = db.session.createMany.mock.calls[0][0].data as { startTime: Date }[];
    expect(data.map((s) => s.startTime)).toEqual([oct(2), oct(16)]);
  });

  it("a weekly rule with no days is refused (review on #116)", async () => {
    expect((await post({ ...body, daysOfWeek: [] })).status).toBe(400);
    expect(db.classScheduleRule.create).not.toHaveBeenCalled();
  });

  it("another centre's class is forbidden and nothing is read or written", async () => {
    db.classCohort.findUnique.mockResolvedValue({ centreId: "c2", teacherId: "t9", name: "Other" });
    expect((await post(body)).status).toBe(403);
    expect(db.session.findMany).not.toHaveBeenCalled();
    expect(db.classScheduleRule.create).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/academic/sessions/[sessionId]/mode — room check", () => {
  const existing = {
    id: "s1", title: "Tuesday group", centreId: "c1", tutorId: "t1", status: "SCHEDULED",
    startTime: oct(13), endTime: oct(13, 17, 30), duration: 60,
    sessionMode: "ONLINE", meetingLink: "https://meet.example/x", physicalLocation: null, studentEnrollments: [],
  };
  const patch = (b: unknown) => patchMode(req("/api/academic/sessions/s1/mode", "PATCH", b), { params: Promise.resolve({ sessionId: "s1" }) });

  beforeEach(() => {
    asUser("TEACHER", "t1");
    db.session.findUnique.mockResolvedValue(existing);
    db.session.update.mockImplementation(({ data }: { data: Record<string, unknown> }) => Promise.resolve({ ...existing, ...data }));
  });

  it("a room already booked at that time → 409 naming the session; no update", async () => {
    sessions([row({ tutorId: "t2", sessionMode: "PHYSICAL", physicalLocation: "Room 2", startTime: oct(13, 17, 0), endTime: oct(13, 18, 0) })]);
    const res = await patch({ sessionMode: "PHYSICAL", physicalLocation: "room 2" });
    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.error).toContain("Room 2");
    expect(json.error).toContain("Programming Workshop");
    expect(db.session.update).not.toHaveBeenCalled();
    const where = db.session.findMany.mock.calls[0][0].where;
    expect(where).toMatchObject({ centreId: "c1", id: { not: "s1" } });
    expect(where.OR).toEqual([{ physicalLocation: { equals: "room 2", mode: "insensitive" } }]);
  });

  it("only the room is checked: the tutor's own other session does not block a room change", async () => {
    sessions([row({ startTime: oct(13, 17, 0), endTime: oct(13, 18, 0) })]); // same tutor, online, overlapping
    expect((await patch({ sessionMode: "PHYSICAL", physicalLocation: "Room 2" })).status).toBe(200);
    expect(auditUpdate).toHaveBeenCalled();
  });

  it("switching to online has no room, so nothing is checked", async () => {
    db.session.findUnique.mockResolvedValue({ ...existing, sessionMode: "PHYSICAL", physicalLocation: "Room 2", meetingLink: null });
    expect((await patch({ sessionMode: "ONLINE", meetingLink: "https://meet.example/y" })).status).toBe(200);
    expect(db.session.findMany).not.toHaveBeenCalled();
  });
});

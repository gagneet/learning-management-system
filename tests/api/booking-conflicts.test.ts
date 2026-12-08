// @featuretrace:booking-conflicts — WF-10: a tutor or room is never double-booked; a student double-booking needs a tick.
// Layer: test
// Data flow: tests → findConflicts / conflictsWith (pure) → POST sessions/manage, PUT sessions/[sessionId],
//            POST sessions/[sessionId]/students → 409 or write (centre-scoped)
// Related: lib/tutoring/booking-conflicts.ts
//          app/api/academic/sessions/manage/route.ts
//          app/api/academic/sessions/[sessionId]/route.ts
//          app/api/academic/sessions/[sessionId]/students/route.ts
//          prisma/seed-demo-term.ts
//          prisma/seed-one-off-sessions.ts (WF-10c)
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditCreate } from "@/lib/audit";
import { zonedTimeToUtc } from "@/lib/academic/timezone";
import {
  clashingPairs,
  conflictRefusal,
  conflictsWith,
  findConflicts,
  overlaps,
  overrideTick,
  type Booking,
} from "@/lib/tutoring/booking-conflicts";
import { POST as createSession } from "@/app/api/academic/sessions/manage/route";
import { PUT as putSession } from "@/app/api/academic/sessions/[sessionId]/route";
import { POST as addStudent } from "@/app/api/academic/sessions/[sessionId]/students/route";
import { rosters, termOccurrences, TIMETABLE } from "../../prisma/seed-demo-term";
import { oneOffSessions, type OneOffSession } from "../../prisma/seed-one-off-sessions";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));
vi.mock("@/lib/tutoring/session-plan", () => ({ generateSessionPlans: vi.fn().mockResolvedValue({ warnings: [] }) }));
vi.mock("@/lib/prisma", () => {
  const client = {
    session: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    user: { findUnique: vi.fn() },
    center: { findUnique: vi.fn() },
    studentSessionEnrollment: { findUnique: vi.fn(), count: vi.fn(), create: vi.fn(), createManyAndReturn: vi.fn() },
    $executeRaw: vi.fn(),
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((fn: (tx: typeof client) => unknown) => fn(client));
  return { prisma: client };
});

type Model = Record<string, Mock>;
const db = prisma as unknown as Record<"session" | "user" | "center" | "studentSessionEnrollment", Model>;
const asUser = (role: string, id: string, centerId = "c1") =>
  (auth as Mock).mockResolvedValue({ user: { id, role, centerId, name: "Test User" } });
const req = (url: string, method: string, body: unknown): NextRequest =>
  new NextRequest(`http://localhost${url}`, { method, body: JSON.stringify(body) });

const at = (hhmm: string) => new Date(`2026-12-08T${hhmm}:00.000Z`);
const booking = (over: Partial<Booking> = {}): Booking => ({
  id: "b1",
  title: "Introduction to Programming",
  status: "SCHEDULED",
  startTime: at("10:00"),
  endTime: at("11:00"),
  duration: null,
  tutorId: "t1",
  sessionMode: "ONLINE",
  physicalLocation: null,
  students: [],
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  db.session.findMany.mockResolvedValue([]);
  db.center.findUnique.mockResolvedValue({ timezone: "UTC", settings: null });
});

describe("overlaps / conflictsWith (pure)", () => {
  it("back-to-back sessions are not a conflict", () => {
    expect(overlaps(at("10:00"), at("11:00"), at("11:00"), at("12:00"))).toBe(false);
    expect(overlaps(at("10:00"), at("11:00"), at("10:59"), at("12:00"))).toBe(true);
    const c = conflictsWith({ start: at("11:00"), end: at("12:00"), tutorId: "t1" }, [booking()]);
    expect(c.tutor).toEqual([]);
  });

  it("a Cancelled session never conflicts", () => {
    const c = conflictsWith({ start: at("10:00"), end: at("11:00"), tutorId: "t1" }, [booking({ status: "CANCELLED" })]);
    expect(c.tutor).toEqual([]);
  });

  it("finds the tutor, the room and each student, naming the session", () => {
    const other = booking({
      sessionMode: "PHYSICAL",
      physicalLocation: "Room 2",
      tutorId: "t9",
      students: [{ id: "s1", name: "Jane" }],
    });
    const c = conflictsWith(
      { start: at("10:30"), end: at("11:30"), tutorId: "t9", room: " room 2 ", studentIds: ["s1", "s2"] },
      [other],
    );
    expect(c.tutor.map((x) => x.title)).toEqual(["Introduction to Programming"]);
    expect(c.room.map((x) => x.sessionId)).toEqual(["b1"]);
    expect(c.students).toEqual([expect.objectContaining({ studentId: "s1", studentName: "Jane", sessionId: "b1" })]);
  });

  it("an online session has no room to clash", () => {
    const c = conflictsWith({ start: at("10:00"), end: at("11:00"), room: "Room 2" }, [booking({ physicalLocation: "Room 2" })]);
    expect(c.room).toEqual([]);
  });

  it("no end time: duration, else 60 minutes", () => {
    const slot = { start: at("10:45"), end: at("11:15"), tutorId: "t1" };
    expect(conflictsWith(slot, [booking({ endTime: null, duration: 30 })]).tutor).toEqual([]);
    expect(conflictsWith(slot, [booking({ endTime: null, duration: null })]).tutor).toHaveLength(1);
  });

  it("DST change: a 1:30–3:30 am session on 4 Oct 2026 in Sydney lasts one real hour", () => {
    const tz = "Australia/Sydney";
    const start = zonedTimeToUtc(2026, 9, 4, 1, 30, tz);
    const end = zonedTimeToUtc(2026, 9, 4, 3, 30, tz);
    expect(end.getTime() - start.getTime()).toBe(60 * 60_000);
    const next = { start: end, end: new Date(end.getTime() + 3_600_000), tutorId: "t1" };
    expect(conflictsWith(next, [booking({ startTime: start, endTime: end })]).tutor).toEqual([]);
  });

  it("editing a session does not conflict with itself", () => {
    const c = conflictsWith({ start: at("10:00"), end: at("11:00"), tutorId: "t1", excludeSessionId: "b1" }, [booking()]);
    expect(c.tutor).toEqual([]);
  });

  it("refusal: tutor/room block; a student clash warns unless allowed", () => {
    const tutorClash = conflictsWith({ start: at("10:00"), end: at("11:00"), tutorId: "t1" }, [booking()]);
    expect(conflictRefusal(tutorClash, "UTC", true)).toMatchObject({ canOverride: false });
    expect(conflictRefusal(tutorClash, "UTC", true)?.error).toContain("Introduction to Programming");
    const studentClash = conflictsWith({ start: at("10:00"), end: at("11:00"), studentIds: ["s1"] }, [
      booking({ students: [{ id: "s1", name: "Jane" }] }),
    ]);
    const warn = conflictRefusal(studentClash, "UTC", false);
    expect(warn).toMatchObject({ canOverride: true });
    expect(warn?.warnings[0]).toMatch(/^Jane is also in “Introduction to Programming”/);
    expect(conflictRefusal(studentClash, "UTC", true)).toBeNull();
  });
});

describe("overrideTick (planner)", () => {
  it("asks for a tick naming the busy students", () => {
    expect(overrideTick(["Jane", "Leo"], null, "k1")).toBe("Book them anyway: Jane, Leo will be in two sessions at once.");
  });
  it("asks after the server warned for this exact booking, even if the picker saw nothing", () => {
    expect(overrideTick([], "k1", "k1")).toMatch(/^Book them anyway: a student/);
  });
  it("forgets a server warning once the time, length or students change (review on #107)", () => {
    expect(overrideTick([], "k1", "k2")).toBeNull();
  });
});

describe("clashingPairs: the early stop never hides a clash (review on #107)", () => {
  it("finds a1 × b when a short session sits between them", () => {
    const pairs = clashingPairs([
      booking({ id: "a1", startTime: at("09:00"), endTime: at("13:00") }),
      booking({ id: "a2", startTime: at("10:00"), endTime: at("11:00"), tutorId: "t2" }),
      booking({ id: "b", startTime: at("12:30"), endTime: at("13:30") }),
    ]);
    expect(pairs).toEqual([["a1", "b"]]);
  });
});

describe("findConflicts (query)", () => {
  it("is centre-scoped, skips Cancelled and the session being edited", async () => {
    await findConflicts(prisma, "c1", { start: at("10:00"), end: at("11:00"), tutorId: "t1", studentIds: ["s1"], excludeSessionId: "x" });
    const where = db.session.findMany.mock.calls[0][0].where;
    expect(where).toMatchObject({ centreId: "c1", status: { not: "CANCELLED" }, id: { not: "x" }, startTime: { lt: at("11:00") } });
  });

  it("asks nothing when there is no tutor, room or student to check", async () => {
    const c = await findConflicts(prisma, "c1", { start: at("10:00"), end: at("11:00") });
    expect(db.session.findMany).not.toHaveBeenCalled();
    expect(c).toEqual({ tutor: [], room: [], students: [] });
  });
});

const clashRow = (over: Record<string, unknown> = {}) => ({
  id: "other",
  title: "Programming Workshop",
  status: "SCHEDULED",
  startTime: new Date("2026-12-08T06:00:00.000Z"),
  endTime: new Date("2026-12-08T07:00:00.000Z"),
  duration: 60,
  tutorId: "t1",
  sessionMode: "ONLINE",
  physicalLocation: null,
  studentEnrollments: [],
  ...over,
});

describe("POST /api/academic/sessions/manage — conflicts", () => {
  const body = {
    title: "Tuesday group",
    sessionMode: "PHYSICAL",
    physicalLocation: "Room 2",
    startTime: "2026-12-08T06:30:00.000Z",
    tutorId: "t1",
    studentEnrollments: [{ studentId: "st1" }],
  };
  beforeEach(() => {
    asUser("TEACHER", "t1");
    db.user.findUnique.mockImplementation(({ where }: { where: { id: string } }) =>
      Promise.resolve(where.id === "t1" ? { role: "TEACHER", centerId: "c1" } : { role: "STUDENT", centerId: "c1" }),
    );
    db.session.create.mockResolvedValue({ id: "s1" });
    db.studentSessionEnrollment.createManyAndReturn.mockResolvedValue([{ id: "e1", studentId: "st1" }]);
    db.session.findUnique.mockResolvedValue({ id: "s1", studentEnrollments: [] });
  });

  it("tutor overlap → 409 naming the clashing session, nothing written", async () => {
    db.session.findMany.mockResolvedValue([clashRow()]);
    const res = await createSession(req("/api/academic/sessions/manage", "POST", { ...body, allowOverlap: true }));
    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.error).toContain("Programming Workshop");
    expect(json.canOverride).toBe(false);
    expect(json.conflicts.tutor[0].sessionId).toBe("other");
    expect(db.session.create).not.toHaveBeenCalled();
  });

  it("room overlap → 409", async () => {
    db.session.findMany.mockResolvedValue([clashRow({ tutorId: "t2", sessionMode: "PHYSICAL", physicalLocation: "Room 2" })]);
    const res = await createSession(req("/api/academic/sessions/manage", "POST", body));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toContain("Room 2");
  });

  it("student overlap → warning; accepted with allowOverlap and recorded in the audit", async () => {
    db.session.findMany.mockResolvedValue([clashRow({ tutorId: "t2", studentEnrollments: [{ student: { id: "st1", name: "Jane" } }] })]);
    const warned = await createSession(req("/api/academic/sessions/manage", "POST", body));
    expect(warned.status).toBe(409);
    const json = await warned.json();
    expect(json.canOverride).toBe(true);
    expect(json.warnings[0]).toMatch(/^Jane is also in “Programming Workshop”/);
    expect(db.session.create).not.toHaveBeenCalled();

    const ok = await createSession(req("/api/academic/sessions/manage", "POST", { ...body, allowOverlap: true }));
    expect(ok.status).toBe(201);
    expect((await ok.json()).warnings).toEqual(expect.arrayContaining([expect.stringMatching(/^Jane is also in/)]));
    expect((auditCreate as Mock).mock.calls[0][5]).toMatchObject({ overlapAccepted: [expect.stringMatching(/^Jane/)] });
  });

  it("checks the tutor, room and students against the new session's window", async () => {
    await createSession(req("/api/academic/sessions/manage", "POST", body));
    const where = db.session.findMany.mock.calls[0][0].where;
    expect(where.centreId).toBe("c1");
    expect(where.OR).toEqual(
      expect.arrayContaining([{ tutorId: "t1" }, { physicalLocation: { equals: "Room 2", mode: "insensitive" } }]),
    );
  });
});

describe("PUT /api/academic/sessions/[sessionId] — moving a session", () => {
  const existing = {
    id: "s1",
    title: "Tuesday group",
    centreId: "c1",
    tutorId: "t1",
    status: "SCHEDULED",
    startTime: new Date("2026-12-08T03:00:00.000Z"),
    endTime: new Date("2026-12-08T04:00:00.000Z"),
    duration: 60,
    sessionMode: "PHYSICAL",
    physicalLocation: "Room 2",
    studentEnrollments: [{ studentId: "st1" }],
  };
  const put = (b: unknown) => putSession(req("/api/academic/sessions/s1", "PUT", b), { params: Promise.resolve({ sessionId: "s1" }) });
  beforeEach(() => {
    asUser("TEACHER", "t1");
    db.session.findUnique.mockResolvedValue(existing);
    db.session.update.mockResolvedValue({ ...existing, startTime: new Date("2026-12-08T06:30:00.000Z") });
  });

  it("refuses a move onto the tutor's other session", async () => {
    db.session.findMany.mockResolvedValue([clashRow()]);
    const res = await put({ startTime: "2026-12-08T06:30:00.000Z", endTime: "2026-12-08T07:30:00.000Z" });
    expect(res.status).toBe(409);
    expect(db.session.update).not.toHaveBeenCalled();
    const where = db.session.findMany.mock.calls[0][0].where;
    expect(where.id).toEqual({ not: "s1" });
    expect(where.OR).toEqual(expect.arrayContaining([{ studentEnrollments: { some: { studentId: { in: ["st1"] } } } }]));
  });

  it("refuses an end before the start", async () => {
    const res = await put({ startTime: "2026-12-08T06:30:00.000Z", endTime: "2026-12-08T06:00:00.000Z" });
    expect(res.status).toBe(400);
  });

  it("a status-only change does not check times", async () => {
    await put({ status: "CANCELLED" });
    expect(db.session.findMany).not.toHaveBeenCalled();
  });
});

describe("POST /api/academic/sessions/[sessionId]/students — adding a student", () => {
  const add = (b: unknown) => addStudent(req("/api/academic/sessions/s1/students", "POST", b), { params: Promise.resolve({ sessionId: "s1" }) });
  beforeEach(() => {
    asUser("CENTER_ADMIN", "u1");
    db.session.findUnique.mockResolvedValue({
      id: "s1", tutorId: "t1", centreId: "c1", maxStudents: 5, status: "SCHEDULED",
      startTime: new Date("2026-12-08T06:30:00.000Z"), endTime: null, duration: 60,
    });
    db.user.findUnique.mockResolvedValue({ id: "st1", centerId: "c1", role: "STUDENT" });
    db.studentSessionEnrollment.findUnique.mockResolvedValue(null);
    db.studentSessionEnrollment.count.mockResolvedValue(0);
    db.studentSessionEnrollment.create.mockResolvedValue({ id: "e1", student: { name: "Jane" } });
  });

  it("warns when the student is busy, and adds them with allowOverlap", async () => {
    db.session.findMany.mockResolvedValue([clashRow({ tutorId: "t2", studentEnrollments: [{ student: { id: "st1", name: "Jane" } }] })]);
    const warned = await add({ studentId: "st1" });
    expect(warned.status).toBe(409);
    expect((await warned.json()).canOverride).toBe(true);
    expect(db.studentSessionEnrollment.create).not.toHaveBeenCalled();
    const ok = await add({ studentId: "st1", allowOverlap: true });
    expect(ok.status).toBe(201);
    const where = db.session.findMany.mock.calls[0][0].where;
    expect(where).toMatchObject({ centreId: "c1", id: { not: "s1" } });
  });
});

describe("demo seed term has no double bookings", () => {
  const tz = "Australia/Sydney";
  const students = [Array.from({ length: 9 }, (_, i) => `a${i}`), Array.from({ length: 7 }, (_, i) => `b${i}`)];
  const groups = rosters(students);
  // A run at 9:00 am and at 4:45 pm on each day of one week (the generator depends on "now").
  const runs = Array.from({ length: 7 }, (_, d) => [`2026-12-0${d + 1}T22:00:00Z`, `2026-12-0${d + 1}T05:45:00Z`]).flat();

  it.each(runs)("seed run at %s", (iso) => {
    const occ = termOccurrences(TIMETABLE, new Date(iso), tz, 14, 2);
    const timetable: Booking[] = occ.map((o, i) => ({
      id: `o${i}`,
      title: o.slot.title,
      status: o.status,
      startTime: o.start,
      endTime: o.end,
      tutorId: `t${o.slot.tutor}`,
      sessionMode: o.slot.mode,
      physicalLocation: o.slot.room,
      students: groups[o.slotIndex].map((id) => ({ id, name: id })),
    }));
    expect(clashingPairs(timetable)).toEqual([]);
  });

  it("clashingPairs finds a real clash", () => {
    expect(clashingPairs([booking(), booking({ id: "b2", startTime: at("10:30"), endTime: at("11:30") })])).toHaveLength(1);
  });
});

describe("WF-10c: the seed's one-off sessions never double-book anyone", () => {
  const tz = "Australia/Sydney";
  const ONE_OFF_STUDENTS = ["s1", "s2", "s3", "s4"];
  const AGE = ["age0", "age1", "age2"];
  const ROOM = ["room0", "room1", "room2", "room3", "room4"];
  // As in prisma/seed.ts: tutor 0 teaches students 1–4, the age-band students and two room students; tutor 1 the rest.
  const byTutor = [[...ONE_OFF_STUDENTS, ...AGE, ROOM[0], ROOM[1]], ["s5", "s6", "s7", "s8", ROOM[2], ROOM[3], ROOM[4]]];
  const liveStudents = ["s1", "s2", ...AGE, ...ROOM, "s3", "s4"];
  const groups = rosters(byTutor);

  const oneOffBookings = (sessions: OneOffSession[]): Booking[] =>
    sessions.map((s, i) => ({
      id: `one-off ${i} ${s.data.title}`,
      title: s.data.title,
      status: s.data.status,
      startTime: s.data.startTime,
      endTime: s.data.endTime,
      tutorId: `t${s.tutor}`,
      sessionMode: s.data.sessionMode,
      physicalLocation: s.data.physicalLocation ?? null,
      students: s.enrolments.map((e) => ({ id: ONE_OFF_STUDENTS[e.student], name: ONE_OFF_STUDENTS[e.student] })),
    }));

  /** The whole seeded timetable at `now`: one-offs, the term and the live room, after seedLiveSession's step-aside rule. */
  const timetable = (now: Date, sessions: OneOffSession[] = Object.values(oneOffSessions(now, tz))): Booking[] => {
    const term: Booking[] = termOccurrences(TIMETABLE, now, tz, 14, 2).map((o, i) => ({
      id: `term ${i} ${o.slot.title}`,
      title: o.slot.title,
      status: o.status,
      startTime: o.start,
      endTime: o.end,
      tutorId: `t${o.slot.tutor}`,
      sessionMode: o.slot.mode,
      physicalLocation: o.slot.room,
      students: groups[o.slotIndex].map((id) => ({ id, name: id })),
    }));
    const liveStart = new Date(now.getTime() - 25 * 60_000);
    const live: Booking = {
      id: "live",
      title: "Maths & English — Room 2",
      status: "LIVE",
      startTime: liveStart,
      endTime: new Date(liveStart.getTime() + 90 * 60_000),
      tutorId: "t0",
      sessionMode: "HYBRID",
      physicalLocation: "Room 2",
      students: liveStudents.map((id) => ({ id, name: id })),
    };
    const stepAside = conflictsWith(
      { start: live.startTime, end: live.endTime as Date, tutorId: "t0", room: "Room 2", studentIds: liveStudents },
      [...oneOffBookings(sessions), ...term],
    );
    const cancelled = new Set([...stepAside.tutor, ...stepAside.room, ...stepAside.students].map((c) => c.sessionId));
    return [...oneOffBookings(sessions), ...term]
      .map((b) => (cancelled.has(b.id) ? { ...b, status: "CANCELLED" as const } : b))
      .concat(live);
  };

  // Each day of one week (Tue 1 – Mon 7 Dec 2026) at 7:00 am, 10:30 am, 1:30 pm, 4:45 pm and 11:30 pm Sydney (UTC+11).
  const runs = Array.from({ length: 7 }, (_, d) =>
    [[7, 0], [10, 30], [13, 30], [16, 45], [23, 30]].map(([h, m]) => zonedTimeToUtc(2026, 11, d + 1, h, m, tz).toISOString()),
  ).flat();

  it.each(runs)("seed run at %s: no tutor, room or student clash", (iso) => {
    expect(clashingPairs(timetable(new Date(iso)))).toEqual([]);
  });

  it("the run that spans the DST change (Sat 3 Oct 2026, 11:30 pm Sydney) is clean too", () => {
    expect(clashingPairs(timetable(zonedTimeToUtc(2026, 9, 3, 23, 30, tz)))).toEqual([]);
  });

  it("is the eleven sessions the seed creates, with their enrolments", () => {
    const s = oneOffSessions(new Date("2026-12-08T03:00:00Z"), tz);
    expect(Object.keys(s)).toHaveLength(11);
    expect(Object.values(s).map((x) => x.enrolments.length)).toEqual([3, 3, 2, 2, 3, 2, 3, 2, 3, 2, 0]);
    expect(s.todaySession2.data).toMatchObject({ sessionMode: "PHYSICAL", physicalLocation: "Room 101, Main Campus Building" });
    expect(s.todaySession1.data.physicalLocation).toBeUndefined();
  });

  it("status: ended by now → Completed, still to end → Scheduled", () => {
    // 2:30 pm Sydney on Tue 8 Dec: the 10:00 Q&A is over, the 2:00–3:00 HTML workshop is not.
    const s = oneOffSessions(zonedTimeToUtc(2026, 11, 8, 14, 30, tz), tz);
    expect(s.todaySession1.data.status).toBe("COMPLETED");
    expect(s.todaySession2.data.status).toBe("SCHEDULED");
    expect(s.completedSession1.data.status).toBe("COMPLETED");
    expect(s.tomorrowSession1.data.status).toBe("SCHEDULED");
  });

  it("would catch a one-off moved onto a term class", () => {
    const now = zonedTimeToUtc(2026, 11, 6, 9, 0, tz); // Sunday, so tomorrow is Monday (4:00 pm Room 2 class)
    const s = oneOffSessions(now, tz);
    const css = s.tomorrowSession2;
    const moved = { ...css, data: { ...css.data, startTime: zonedTimeToUtc(2026, 11, 7, 16, 0, tz), endTime: zonedTimeToUtc(2026, 11, 7, 17, 0, tz) } };
    expect(clashingPairs(timetable(now, [...Object.values(s).filter((x) => x !== css), moved]))).not.toEqual([]);
  });
});

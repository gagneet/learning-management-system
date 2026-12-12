// @featuretrace:todays-sessions — WF-5 daily reminder: a session nobody started and nobody resolved. Its tutor is told every day,
// with a link to the session; the centre's admins and supervisors are told once it is 24 h past its end.
// Layer: test
// Data flow: tests → scripts/remindUnresolvedSessions.ts → prisma.notification.createMany (mocked) (global job, per-centre recipients)
// Related: scripts/remindUnresolvedSessions.ts
//          lib/tutoring/run-sheet.ts (neverStarted)
//          lib/notifications.ts (SESSION_UNRESOLVED)
import type { Mock } from "vitest";
import { prisma } from "@/lib/prisma";
import { remindUnresolvedSessions, REMIND_LOOKBACK_DAYS } from "@/scripts/remindUnresolvedSessions";
import { loadEarlierUnresolved } from "@/lib/tutoring/run-sheet-load";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    session: { findMany: vi.fn() },
    user: { findMany: vi.fn() },
    center: { findMany: vi.fn(), findUnique: vi.fn() },
    notification: { createMany: vi.fn(), findMany: vi.fn() },
  },
}));
const db = prisma as unknown as {
  session: { findMany: Mock };
  user: { findMany: Mock };
  center: { findMany: Mock; findUnique: Mock };
  notification: { createMany: Mock; findMany: Mock };
};

const NOW = new Date("2026-12-09T22:00:00Z"); // 9 am Thu 10 Dec Sydney
const HOUR = 3_600_000;
const session = (over: Record<string, unknown>) => ({
  id: "s1", title: "Maths", status: "SCHEDULED", centreId: "c1", tutorId: "t1",
  startTime: new Date(NOW.getTime() - 3 * HOUR), endTime: new Date(NOW.getTime() - 2 * HOUR), duration: 60,
  ...over,
});
type Row = { userId: string; type: string; title: string; message: string; link: string; priority: string; data: Record<string, unknown> };
const sent = (): Row[] => (db.notification.createMany.mock.calls[0]?.[0] as { data: Row[] } | undefined)?.data ?? [];

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  db.center.findMany.mockResolvedValue([{ id: "c1", timezone: "Australia/Sydney" }]);
  db.user.findMany.mockResolvedValue([
    { id: "sup1", centerId: "c1" },
    { id: "adm1", centerId: "c1" },
  ]);
  db.notification.createMany.mockResolvedValue({ count: 0 });
  db.notification.findMany.mockResolvedValue([]);
});

describe("remindUnresolvedSessions", () => {
  it("looks only at SCHEDULED sessions that started within the look-back window", async () => {
    db.session.findMany.mockResolvedValue([]);
    await remindUnresolvedSessions(NOW);
    expect(db.session.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: "SCHEDULED", startTime: { gte: new Date(NOW.getTime() - REMIND_LOOKBACK_DAYS * 24 * HOUR), lt: NOW } },
    }));
    expect(db.notification.createMany).not.toHaveBeenCalled();
  });

  it("positive: the tutor is reminded, with a link to the session page where they resolve it", async () => {
    db.session.findMany.mockResolvedValue([session({})]);
    const r = await remindUnresolvedSessions(NOW);
    expect(sent()).toEqual([
      expect.objectContaining({ userId: "t1", type: "SESSION_UNRESOLVED", link: "/dashboard/tutor/sessions/s1", data: { sessionId: "s1" } }),
    ]);
    expect(sent()[0].message).toMatch(/Maths.*Thu,? 10 Dec.*did it run/i);
    expect(r).toEqual({ sessions: 1, tutors: 1, leaders: 0 });
  });

  it("positive: after 24 h the centre's admins and supervisors are told too, one message each per centre", async () => {
    const old = { startTime: new Date(NOW.getTime() - 30 * HOUR), endTime: new Date(NOW.getTime() - 29 * HOUR) };
    db.session.findMany.mockResolvedValue([session({ id: "s1", ...old }), session({ id: "s2", tutorId: "t2", ...old })]);
    const r = await remindUnresolvedSessions(NOW);
    expect(db.user.findMany).toHaveBeenCalledWith({
      where: { role: { in: ["CENTER_ADMIN", "CENTER_SUPERVISOR"] }, centerId: { in: ["c1"] }, deactivatedAt: null },
      select: { id: true, centerId: true },
    });
    const leaders = sent().filter((n) => n.type === "SESSIONS_UNRESOLVED_CENTRE");
    expect(leaders.map((n) => n.userId).sort()).toEqual(["adm1", "sup1"]);
    expect(leaders[0]).toMatchObject({ link: "/dashboard/supervisor/today", data: { count: 2 } });
    expect(leaders[0].message).toMatch(/^2 sessions/);
    expect(r).toEqual({ sessions: 2, tutors: 2, leaders: 2 });
  });

  it("negative: a session still inside its time, or resolved, or under 24 h past its end, does not reach the leaders", async () => {
    db.session.findMany.mockResolvedValue([
      session({ id: "now", startTime: new Date(NOW.getTime() - 30 * 60_000), endTime: new Date(NOW.getTime() + 30 * 60_000) }),
      session({ id: "ran", status: "COMPLETED" }),
      session({ id: "recent" }),
    ]);
    await remindUnresolvedSessions(NOW);
    expect(sent().map((n) => n.userId)).toEqual(["t1"]);
    expect(sent()[0].data).toEqual({ sessionId: "recent" });
    expect(db.user.findMany).not.toHaveBeenCalled();
  });

  it("edge: a session with no end time uses its duration; leaders of other centres are not told", async () => {
    db.session.findMany.mockResolvedValue([
      session({ id: "a", centreId: "c2", endTime: null, duration: 90, startTime: new Date(NOW.getTime() - 27 * HOUR) }),
    ]);
    db.center.findMany.mockResolvedValue([{ id: "c2", timezone: "Australia/Perth" }]);
    db.user.findMany.mockResolvedValue([{ id: "sup2", centerId: "c2" }]);
    await remindUnresolvedSessions(NOW);
    // 27 h ago + 90 min = 25.5 h past its end
    expect(sent().map((n) => n.userId)).toEqual(["t1", "sup2"]);
    expect(db.user.findMany.mock.calls[0][0].where.centerId).toEqual({ in: ["c2"] });
  });
});

describe("remindUnresolvedSessions: once a day", () => {
  it("a second run the same day sends nothing new (tutor per session, leader per centre)", async () => {
    const old = { startTime: new Date(NOW.getTime() - 30 * HOUR), endTime: new Date(NOW.getTime() - 29 * HOUR) };
    db.session.findMany.mockResolvedValue([session({ id: "s1", ...old }), session({ id: "s2", tutorId: "t2", ...old })]);
    db.notification.findMany.mockResolvedValue([
      { userId: "t1", type: "SESSION_UNRESOLVED", link: "/dashboard/tutor/sessions/s1" },
      { userId: "sup1", type: "SESSIONS_UNRESOLVED_CENTRE", link: "/dashboard/supervisor/today" },
    ]);
    const r = await remindUnresolvedSessions(NOW);
    expect(db.notification.findMany).toHaveBeenCalledWith({
      where: { type: { in: ["SESSION_UNRESOLVED", "SESSIONS_UNRESOLVED_CENTRE"] }, createdAt: { gte: new Date(NOW.getTime() - 20 * HOUR) } },
      select: { userId: true, type: true, link: true },
    });
    expect(sent().map((n) => n.userId).sort()).toEqual(["adm1", "t2"]);
    expect(r).toEqual({ sessions: 2, tutors: 2, leaders: 1 });
  });
  it("edge: nothing new at all → no insert", async () => {
    db.session.findMany.mockResolvedValue([session({})]);
    db.notification.findMany.mockResolvedValue([{ userId: "t1", type: "SESSION_UNRESOLVED", link: "/dashboard/tutor/sessions/s1" }]);
    await remindUnresolvedSessions(NOW);
    expect(db.notification.createMany).not.toHaveBeenCalled();
  });
});

describe("loadEarlierUnresolved (Today in the centre, where the leaders' reminder leads)", () => {
  it("this centre's never-started sessions from the last week, before today in the centre's zone", async () => {
    db.center.findUnique.mockResolvedValue({ timezone: "Australia/Sydney" });
    db.session.findMany.mockResolvedValue([
      { id: "old", title: "Maths", status: "SCHEDULED", startTime: new Date(NOW.getTime() - 30 * HOUR), endTime: new Date(NOW.getTime() - 29 * HOUR), duration: 60, tutor: { name: "John" } },
    ]);
    const rows = await loadEarlierUnresolved("c1", NOW);
    const todayStart = new Date("2026-12-09T13:00:00Z"); // midnight Thu 10 Dec Sydney
    expect(db.session.findMany.mock.calls[0][0].where).toEqual({
      centreId: "c1",
      status: "SCHEDULED",
      startTime: { gte: new Date(todayStart.getTime() - REMIND_LOOKBACK_DAYS * 24 * HOUR), lt: todayStart },
    });
    expect(rows).toEqual([{ id: "old", title: "Maths", startTime: expect.any(Date), tutorName: "John" }]);
  });
});

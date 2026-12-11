// @featuretrace:session-expiry — A LIVE session closes itself once its time (plus a short grace) is up, so Home, the sidebar and students move on.
// Layer: test
// Data flow: tests → lib/tutoring/session-expiry.ts (sessionEnd, isExpired, closeExpiredSessions) (centre-scoped)
// Related: lib/tutoring/session-expiry.ts
//          scripts/closeExpiredSessions.ts
//          proxy.ts
import { prisma } from "@/lib/prisma";
import { closeExpiredSessions, closeExpiredThrottled, closeHelpForEndedSessions, isExpired, sessionEnd, SESSION_GRACE_MIN } from "@/lib/tutoring/session-expiry";
import { sessionStatusLabel, upNext } from "@/lib/tutoring/my-day";
import { isAfter } from "@/lib/tutoring/run-sheet";

vi.mock("@/lib/prisma", () => {
  const client = {
    session: { findMany: vi.fn(), updateMany: vi.fn() },
    studentSessionEnrollment: { updateMany: vi.fn() },
    helpRequest: { findMany: vi.fn().mockResolvedValue([]), updateManyAndReturn: vi.fn().mockResolvedValue([]) },
    notification: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((fn: (tx: typeof client) => unknown) => fn(client));
  return { prisma: client };
});
vi.mock("@/lib/catchups", () => ({ ensureCatchUpsForSessions: vi.fn().mockResolvedValue([]) }));
import { ensureCatchUpsForSessions } from "@/lib/catchups";
const m = (fn: unknown) => fn as ReturnType<typeof vi.fn>;

const now = new Date("2026-12-07T08:00:00Z");
const ago = (min: number) => new Date(now.getTime() - min * 60_000);

describe("sessionEnd", () => {
  it("uses endTime, else start + duration, else start + 60 min", () => {
    expect(sessionEnd({ startTime: ago(90), endTime: ago(10), duration: 30 })).toEqual(ago(10));
    expect(sessionEnd({ startTime: ago(90), endTime: null, duration: 30 })).toEqual(ago(60));
    expect(sessionEnd({ startTime: ago(90), endTime: null, duration: null })).toEqual(ago(30));
  });
});

describe("isExpired", () => {
  const live = { status: "LIVE" as const, startTime: ago(120), endTime: ago(SESSION_GRACE_MIN + 1), duration: null };
  it("a live session past its end plus the grace has expired", () => {
    expect(isExpired(live, now)).toBe(true);
  });
  it("within the grace it is still live (tutors run over a little)", () => {
    expect(isExpired({ ...live, endTime: ago(SESSION_GRACE_MIN - 1) }, now)).toBe(false);
  });
  it("only LIVE sessions expire", () => {
    expect(isExpired({ ...live, status: "SCHEDULED" }, now)).toBe(false);
    expect(isExpired({ ...live, status: "COMPLETED" }, now)).toBe(false);
  });
});

describe("closeExpiredSessions", () => {
  beforeEach(() => vi.clearAllMocks());
  it("completes only the expired live sessions, in the given centre", async () => {
    m(prisma.session.findMany).mockResolvedValue([
      { id: "old", status: "LIVE", startTime: ago(200), endTime: ago(100), duration: null },
      { id: "now", status: "LIVE", startTime: ago(20), endTime: null, duration: 90 },
    ]);
    m(prisma.session.updateMany).mockResolvedValue({ count: 1 });
    expect(await closeExpiredSessions(now, "c1")).toEqual(["old"]);
    expect(m(prisma.session.findMany).mock.calls[0][0].where).toEqual({ status: "LIVE", centreId: "c1", startTime: { lt: now } });
    // Re-checks LIVE so a tutor's own End (or Cancel) in between wins.
    expect(m(prisma.session.updateMany).mock.calls[0][0]).toEqual({ where: { id: { in: ["old"] }, status: "LIVE" }, data: { status: "COMPLETED" } });
    // WF-3a: the students still open in the closed session are ended too (by nobody: the job).
    expect(m(prisma.studentSessionEnrollment.updateMany).mock.calls[0][0]).toEqual({ where: { sessionId: { in: ["old"] }, endedAt: null }, data: { endedAt: now, endedById: null } });
    // Review on #102: the sessions and their enrolments close in one transaction.
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    // WF-6: absences marked while it ran get their catch-ups now.
    expect(ensureCatchUpsForSessions).toHaveBeenCalledWith(["old"]);
  });
  it("writes nothing when nothing has expired", async () => {
    m(prisma.session.findMany).mockResolvedValue([{ id: "now", status: "LIVE", startTime: ago(20), endTime: null, duration: 90 }]);
    expect(await closeExpiredSessions(now)).toEqual([]);
    expect(prisma.session.updateMany).not.toHaveBeenCalled();
    expect(prisma.studentSessionEnrollment.updateMany).not.toHaveBeenCalled();
    expect(ensureCatchUpsForSessions).not.toHaveBeenCalled();
    expect(m(prisma.session.findMany).mock.calls[0][0].where).toEqual({ status: "LIVE", startTime: { lt: now } }); // the job: every centre
  });
});

describe("closeHelpForEndedSessions (WF-5: nobody can answer a help request once its session is over)", () => {
  const h = (id: string, session: object) => ({ id, session: { endTime: null, duration: 60, ...session } });
  beforeEach(() => vi.clearAllMocks());
  it("positive: closes requests on completed and cancelled sessions, and on sessions that never started and are past end + grace", async () => {
    m(prisma.helpRequest.findMany).mockResolvedValue([
      h("done", { status: "COMPLETED", startTime: ago(30) }),
      h("off", { status: "CANCELLED", startTime: ago(30) }),
      h("never", { status: "SCHEDULED", startTime: ago(60 + SESSION_GRACE_MIN + 1) }),
    ]);
    m(prisma.helpRequest.updateManyAndReturn).mockResolvedValue([{ id: "done" }, { id: "off" }, { id: "never" }]);
    expect(await closeHelpForEndedSessions(now, "c1")).toBe(3);
    const open = ["PENDING", "ACKNOWLEDGED", "IN_PROGRESS"];
    expect(m(prisma.helpRequest.findMany).mock.calls[0][0].where).toEqual({ status: { in: open }, centreId: "c1", session: { status: { not: "LIVE" }, startTime: { lt: now } } });
    // Re-checks that each is still open, so a tutor's own Helped in between wins.
    expect(m(prisma.helpRequest.updateManyAndReturn).mock.calls[0][0]).toEqual({ where: { id: { in: ["done", "off", "never"] }, status: { in: open } }, data: { status: "CANCELLED", resolvedAt: now }, select: { id: true } });
    // NOT-10: and the tutor's notices about them are read.
    expect(m(prisma.notification.updateMany).mock.calls[0][0].where).toMatchObject({ type: "HELP_REQUEST", settledAt: null });
  });
  it("negative: a session due now but still inside its time (the tutor may yet start it) keeps its requests; nothing to close → no write", async () => {
    m(prisma.helpRequest.findMany).mockResolvedValue([h("due", { status: "SCHEDULED", startTime: ago(20) })]);
    expect(await closeHelpForEndedSessions(now)).toBe(0);
    expect(prisma.helpRequest.updateManyAndReturn).not.toHaveBeenCalled();
    expect(m(prisma.helpRequest.findMany).mock.calls[0][0].where).not.toHaveProperty("centreId"); // the job: every centre
  });
  it("edge: within the grace after the end it stays open; an explicit end time wins over the duration", async () => {
    m(prisma.helpRequest.findMany).mockResolvedValue([
      h("grace", { status: "SCHEDULED", startTime: ago(60 + SESSION_GRACE_MIN - 1) }),
      h("short", { status: "SCHEDULED", startTime: ago(50), endTime: ago(SESSION_GRACE_MIN + 1) }),
    ]);
    m(prisma.helpRequest.updateManyAndReturn).mockResolvedValue([{ id: "short" }]);
    await closeHelpForEndedSessions(now);
    expect(m(prisma.helpRequest.updateManyAndReturn).mock.calls[0][0].where.id).toEqual({ in: ["short"] });
  });
});

describe("closeExpiredThrottled (proxy: before any page or API reads status)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m(prisma.session.findMany).mockResolvedValue([]);
    m(prisma.helpRequest.findMany).mockResolvedValue([]);
  });
  it("runs at most once a minute per server process", async () => {
    const t0 = new Date("2026-12-07T09:00:00Z");
    await closeExpiredThrottled(t0);
    await closeExpiredThrottled(new Date(t0.getTime() + 30_000));
    expect(prisma.session.findMany).toHaveBeenCalledTimes(1);
    await closeExpiredThrottled(new Date(t0.getTime() + 61_000));
    expect(prisma.session.findMany).toHaveBeenCalledTimes(2);
  });
  it("two requests at once still run it once (lastRun is set before the first await)", async () => {
    const t0 = new Date("2026-12-07T11:00:00Z");
    await Promise.all([closeExpiredThrottled(t0), closeExpiredThrottled(t0)]);
    expect(prisma.session.findMany).toHaveBeenCalledTimes(1);
  });
  it("never throws: a database error must not break the request", async () => {
    m(prisma.session.findMany).mockRejectedValue(new Error("db down"));
    const err = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(closeExpiredThrottled(new Date("2026-12-07T12:00:00Z"))).resolves.toBeUndefined();
    expect(err).toHaveBeenCalled();
  });
});

describe("the day moves on", () => {
  const s = (id: string, status: "SCHEDULED" | "LIVE" | "COMPLETED", startMin: number, endMin: number) => ({
    id, status, startTime: ago(-startMin), endTime: ago(-endMin), duration: null,
  });
  it("a session that started but was never opened stays in Up next until it ends", () => {
    const list = [s("done", "COMPLETED", -120, -60), s("current", "SCHEDULED", -10, 50), s("next", "SCHEDULED", 90, 150), s("later", "SCHEDULED", 200, 260)];
    expect(upNext(list, now).map((x) => x.id)).toEqual(["current", "next"]);
  });
  it("a scheduled session whose time has passed reads as ended, not 'Not started'", () => {
    expect(sessionStatusLabel(s("x", "SCHEDULED", -90, -30), now)).toBe("Ended · not started");
    expect(sessionStatusLabel(s("x", "SCHEDULED", -5, 55), now)).toBe("Due now · not started");
  });
  it("a live session past its end is treated as after (register, paper) on the run-sheet", () => {
    expect(isAfter(s("x", "LIVE", -90, -5), now)).toBe(true);
    expect(isAfter(s("x", "LIVE", -30, 30), now)).toBe(false);
  });
});

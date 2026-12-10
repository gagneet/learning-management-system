// @featuretrace:todays-sessions — Today's Sessions run-sheet: what each of today's sessions needs before and after, and who is coming.
// Layer: test
// Data flow: tests → lib/tutoring/run-sheet.ts (checks, roster, upNext) + lib/tutoring/run-sheet-load.ts (centre-scoped)
// Related: lib/tutoring/run-sheet.ts
//          lib/tutoring/run-sheet-load.ts
//          app/dashboard/tutor/my-day/page.tsx
import { prisma } from "@/lib/prisma";
import { centreDay, neverStarted, runSheetChecks, rosterRows, sheetSummary, type RunSheetSession } from "@/lib/tutoring/run-sheet";
import { loadEarlierWrapUps, loadTodaysSessions } from "@/lib/tutoring/run-sheet-load";
import { upNext } from "@/lib/tutoring/my-day";
import { getActionCardsForRole } from "@/components/dashboard/config/dashboardActions";

vi.mock("@/lib/academic/route-helpers", async () => ({
  ...(await vi.importActual<object>("@/lib/academic/route-helpers")),
  centreTimezone: vi.fn().mockResolvedValue("Australia/Sydney"),
}));
vi.mock("@/lib/tutoring/close-settings", () => ({ closeSettingsFor: vi.fn().mockResolvedValue({ reopenMinutes: 5, wrapUpDays: 7 }) }));
vi.mock("@/lib/prisma", () => ({
  prisma: { session: { findMany: vi.fn() }, catchUpPackage: { findMany: vi.fn() } },
}));

const m = (fn: unknown) => fn as ReturnType<typeof vi.fn>;
const now = new Date("2026-12-07T06:00:00Z"); // 5 pm Sydney
const at = (h: number) => new Date(now.getTime() + h * 3_600_000);

const enrol = (id: string, name: string, items: { kind: "TUTOR_LED" | "COMPUTER" | "WRITTEN"; title: string; status?: "TODO" | "DONE" | "SKIPPED" }[] = [], unmarkedPaper = 0) => ({
  id: `e-${id}`,
  student: { id, name },
  planItems: items.map((i) => ({ kind: i.kind, title: i.title, status: i.status ?? "TODO" })),
  _count: { paperWork: unmarkedPaper },
  endedAt: null,
  wrapUpAt: null,
});

const session = (over: Partial<RunSheetSession> = {}): RunSheetSession => ({
  id: "s1",
  title: "Maths",
  status: "SCHEDULED",
  sessionMode: "PHYSICAL",
  physicalLocation: "Room 2",
  meetingLink: null,
  startTime: at(1),
  endTime: at(2),
  duration: null,
  maxStudents: null,
  studentEnrollments: [enrol("a", "Ava", [{ kind: "WRITTEN", title: "Fractions sheet" }]), enrol("b", "Ben")],
  attendanceRecords: [],
  ...over,
});

describe("runSheetChecks: before a session", () => {
  it("flags students with no plan, and links to the session to plan them", () => {
    const c = runSheetChecks(session(), new Set(), now);
    expect(c.find((x) => x.key === "plans")).toMatchObject({ tone: "warn", label: "1 of 2 students has no plan", href: "/dashboard/tutor/sessions/s1" });
  });
  it("says plans are ready when everyone has one", () => {
    const s = session({ studentEnrollments: [enrol("a", "Ava", [{ kind: "COMPUTER", title: "Quiz" }])] });
    expect(runSheetChecks(s, new Set(), now).find((x) => x.key === "plans")).toMatchObject({ tone: "ok", label: "Plans ready for all 1" });
  });
  it("asks for paper labels when written work is planned in the room, not online", () => {
    expect(runSheetChecks(session(), new Set(), now).find((x) => x.key === "labels")).toMatchObject({ href: "/dashboard/tutor/sessions/s1/labels" });
    expect(runSheetChecks(session({ sessionMode: "ONLINE" }), new Set(), now).find((x) => x.key === "labels")).toBeUndefined();
  });
  it("names students reported absent and those with open catch-ups", () => {
    const c = runSheetChecks(session({ attendanceRecords: [{ studentId: "b", status: "ABSENT" }] }), new Set(["a"]), now);
    expect(c.find((x) => x.key === "absent")).toMatchObject({ label: "Ben reported absent", tone: "info" });
    expect(c.find((x) => x.key === "catchups")).toMatchObject({ label: "1 coming with a catch-up open", href: "/dashboard/tutor/catchups" });
  });
});

describe("runSheetChecks: after a session", () => {
  it("asks for the register until every student is marked", () => {
    const s = session({ status: "COMPLETED", startTime: at(-2), endTime: at(-1), attendanceRecords: [{ studentId: "a", status: "PRESENT" }] });
    expect(runSheetChecks(s, new Set(), now).find((x) => x.key === "register")).toMatchObject({ tone: "warn", label: "Register: 1 not marked", href: "/dashboard/tutor/attendance/s1" });
    const done = { ...s, attendanceRecords: [{ studentId: "a", status: "PRESENT" }, { studentId: "b", status: "PENDING" }] };
    expect(runSheetChecks(done, new Set(), now).find((x) => x.key === "register")?.tone).toBe("warn"); // PENDING is not marked
  });
  it("a session that ran past its end without being closed counts as after", () => {
    const s = session({ startTime: at(-2), endTime: at(-1) });
    expect(runSheetChecks(s, new Set(), now).map((x) => x.key)).toContain("register");
  });
  it("WF-5: a session nobody started asks first whether it ran; a completed or live one never does", () => {
    const missed = session({ startTime: at(-2), endTime: at(-1) });
    expect(neverStarted(missed, now)).toBe(true);
    expect(runSheetChecks(missed, new Set(), now)[0]).toEqual({ key: "resolve", tone: "warn", label: "Not started: say whether it ran", href: "/dashboard/tutor/sessions/s1" });
    // Negative: ended properly, still running late, or not due yet.
    for (const s of [session({ status: "COMPLETED", startTime: at(-2), endTime: at(-1) }), session({ status: "LIVE", startTime: at(-2), endTime: at(-1) }), session()]) {
      expect(neverStarted(s, now)).toBe(false);
      expect(runSheetChecks(s, new Set(), now).some((c) => c.key === "resolve")).toBe(false);
    }
    // Edge: no end time → start + duration, else 60 min.
    expect(neverStarted(session({ startTime: at(-0.5), endTime: null, duration: null }), now)).toBe(false);
    expect(neverStarted(session({ startTime: at(-1.5), endTime: null, duration: 60 }), now)).toBe(true);
    expect(centreDay([missed, session()], now).unresolved).toBe(1);
  });
  it("counts unmarked paper", () => {
    const s = session({ status: "COMPLETED", startTime: at(-2), endTime: at(-1), studentEnrollments: [enrol("a", "Ava", [], 3)] });
    expect(runSheetChecks(s, new Set(), now).find((x) => x.key === "paper")).toMatchObject({ label: "3 paper pieces to mark", href: "/dashboard/tutor/marking?type=paper" });
  });
  it("a cancelled session has nothing to do", () => {
    expect(runSheetChecks(session({ status: "CANCELLED" }), new Set(), now)).toEqual([]);
  });
});

describe("rosterRows", () => {
  it("lists each student's planned work (skipped items left out) and register state", () => {
    const s = session({
      studentEnrollments: [enrol("a", "Ava", [{ kind: "TUTOR_LED", title: "Decimals" }, { kind: "WRITTEN", title: "Sheet", status: "SKIPPED" }, { kind: "COMPUTER", title: "Quiz", status: "DONE" }]), enrol("b", "Ben")],
      attendanceRecords: [{ studentId: "b", status: "EXCUSED" }],
    });
    const rows = rosterRows(s, new Set(["a"]));
    expect(rows[0]).toMatchObject({ name: "Ava", plan: ["Decimals", "Quiz"], planDone: 1, attendance: "Not marked", catchUp: true });
    expect(rows[1]).toMatchObject({ name: "Ben", plan: [], attendance: "Excused", catchUp: false });
  });
});

describe("sheetSummary and Home's upNext", () => {
  const list = [
    session({ id: "done", status: "COMPLETED", startTime: at(-3), endTime: at(-2) }),
    session({ id: "live", status: "LIVE", startTime: at(-0.5), endTime: at(1) }),
    session({ id: "next", startTime: at(1), endTime: at(2) }),
    session({ id: "later", startTime: at(3), endTime: at(4) }),
    session({ id: "off", status: "CANCELLED", startTime: at(2), endTime: at(3) }),
  ];
  it("counts sessions and students, cancelled left out", () => {
    expect(sheetSummary(list)).toEqual({ sessions: 4, students: 8 });
  });
  it("Home shows what's live and the next one, not the whole day", () => {
    expect(upNext(list, now).map((s) => s.id)).toEqual(["live", "next"]);
    expect(upNext(list.slice(0, 1), now)).toEqual([]);
  });
});

describe("loadTodaysSessions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m(prisma.session.findMany).mockResolvedValue([session()]);
    m(prisma.catchUpPackage.findMany).mockResolvedValue([{ studentId: "a" }]);
  });
  it("reads only this tutor's sessions today in their centre, and open catch-ups of those students in the centre", async () => {
    const d = await loadTodaysSessions("t1", "c1", now);
    const where = m(prisma.session.findMany).mock.calls[0][0].where;
    expect(where).toMatchObject({ tutorId: "t1", centreId: "c1" });
    expect(where.startTime.gte.toISOString()).toBe("2026-12-06T13:00:00.000Z"); // midnight Sydney
    expect(m(prisma.catchUpPackage.findMany).mock.calls[0][0].where).toEqual({
      centreId: "c1",
      studentId: { in: ["a", "b"] },
      status: { in: ["PENDING", "IN_PROGRESS", "OVERDUE"] },
    });
    expect([...d.withCatchUp]).toEqual(["a"]);
    expect(d.timeZone).toBe("Australia/Sydney");
  });
});

describe("tutor nav", () => {
  it("has Today's Sessions as its own page, not Home", () => {
    const card = getActionCardsForRole("TEACHER").find((c) => c.title === "Today's Sessions");
    expect(card?.href).toBe("/dashboard/tutor/my-day");
  });
});

describe("Today in the centre (supervisors)", () => {
  it("centreDay: live now, registers still open, students without a plan, reported absent, tutors working", () => {
    const list = [
      session({ id: "live", status: "LIVE", startTime: at(-0.5), endTime: at(1), tutor: { id: "t-tess", name: "Tess" } }),
      session({ id: "past", status: "COMPLETED", startTime: at(-3), endTime: at(-2), tutor: { id: "t-tom", name: "Tom" } }), // nobody marked
      session({ id: "next", startTime: at(1), endTime: at(2), tutor: { id: "t-tess", name: "Tess" }, attendanceRecords: [{ studentId: "a", status: "ABSENT" }] }),
      session({ id: "off", status: "CANCELLED", startTime: at(2), endTime: at(3), tutor: { id: "t-tom", name: "Tom" } }),
    ];
    expect(centreDay(list, now)).toEqual({ live: 1, registersOpen: 1, wrapUpsOpen: 1, noPlan: 2, absent: 1, tutors: 2, unresolved: 0 });
    // Two tutors who share a name are still two tutors.
    const twins = list.map((s, i) => ({ ...s, tutor: { id: `t${i}`, name: "Sam" } }));
    expect(centreDay(twins, now).tutors).toBe(3); // the cancelled session's tutor isn't working
    // A session without a tutor loaded doesn't count as one more tutor.
    expect(centreDay(list.map(({ tutor: _t, ...s }) => s), now).tutors).toBe(0);
  });

  it("the loader reads every tutor's sessions in the centre when no tutor is given", async () => {
    m(prisma.session.findMany).mockResolvedValue([]);
    await loadTodaysSessions(null, "c1", now);
    const where = m(prisma.session.findMany).mock.calls.at(-1)![0].where;
    expect(where).not.toHaveProperty("tutorId");
    expect(where.centreId).toBe("c1");
  });

  it("supervisors, centre admins and (OPS-12) super admins get a Today card; finance, students and parents don't", () => {
    for (const role of ["CENTER_SUPERVISOR", "CENTER_ADMIN", "SUPER_ADMIN"] as const) {
      expect(getActionCardsForRole(role).find((c) => c.href === "/dashboard/supervisor/today")?.title, role).toBe("Today in the centre");
    }
    for (const role of ["FINANCE_ADMIN", "STUDENT", "PARENT", "ASSESSOR"] as const) {
      expect(getActionCardsForRole(role).map((c) => c.href), role).not.toContain("/dashboard/supervisor/today");
    }
  });
});

// WF-3b: a skipped wrap-up stays on Today's Sessions until it expires.
describe("loadEarlierWrapUps", () => {
  it("lists completed sessions before today with wrap-ups outstanding, until the centre's expiry", async () => {
    const day = 24 * 3_600_000;
    m(prisma.session.findMany).mockResolvedValue([
      { id: "old", title: "Maths", startTime: new Date(now.getTime() - 8 * day), endTime: new Date(now.getTime() - 8 * day + 3_600_000), duration: 60, tutor: { name: "T" }, _count: { studentEnrollments: 2 } },
      { id: "recent", title: "English", startTime: new Date(now.getTime() - 2 * day), endTime: new Date(now.getTime() - 2 * day + 3_600_000), duration: 60, tutor: { name: "T" }, _count: { studentEnrollments: 1 } },
    ]);
    const rows = await loadEarlierWrapUps("t1", "c1", now);
    expect(rows.map((r) => [r.id, r.open])).toEqual([["recent", 1]]);
    const where = m(prisma.session.findMany).mock.calls.at(-1)![0].where;
    expect(where).toMatchObject({ tutorId: "t1", centreId: "c1", status: "COMPLETED", studentEnrollments: { some: { wrapUpAt: null } } });
    expect(where.startTime.lt.getTime()).toBeLessThanOrEqual(now.getTime());
  });
});

// @featuretrace:tutor-my-day — Tutor Home is the one "today" page, and each tile counts what the page it links to shows.
// Layer: test
// Data flow: tests → getActionCardsForRole / getTutorMyDayData (centre-scoped)
// Related: lib/academic/tutor-actions.ts
//          lib/marking/tutor-load.ts (countTutorMarking: the Marking Queue's own where-clauses)
//          lib/tutor-students.ts (needsAttention: My Students' flags)
//          components/dashboard/config/dashboardActions.ts
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActionCardsForRole } from "@/components/dashboard/config/dashboardActions";
import { roleHome } from "@/lib/navigation";
import { getTutorMyDayData } from "@/lib/academic/tutor-actions";
import { ABSENCE_WINDOW_DAYS, flagCountsSelect, flagsFor, needsAttention, studentFlags, tutorStudentWhere } from "@/lib/tutor-students";
import { OPEN_HELP_STATUSES } from "@/lib/help-requests";

vi.mock("@/lib/academic/route-helpers", async () => ({
  ...(await vi.importActual<object>("@/lib/academic/route-helpers")),
  centreTimezone: vi.fn().mockResolvedValue("Australia/Sydney"),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    session: { findMany: vi.fn() },
    helpRequest: { findMany: vi.fn(), count: vi.fn() },
    ageLessonCompletion: { count: vi.fn() },
    paperWork: { count: vi.fn() },
    homeworkAssignment: { count: vi.fn() },
    studentAgeAssessment: { findMany: vi.fn() },
    user: { findMany: vi.fn(), count: vi.fn(async () => 0) },
  },
}));

const m = (fn: unknown) => fn as ReturnType<typeof vi.fn>;
const ROLES: Role[] = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN", "TEACHER", "ASSESSOR", "PARENT", "STUDENT"];

describe("one home per role", () => {
  it("no role has a card for its own Home, or two cards to one page", () => {
    for (const role of ROLES) {
      const hrefs = getActionCardsForRole(role).map((c) => c.href);
      expect(hrefs, role).not.toContain(roleHome(role));
      expect(new Set(hrefs).size, role).toBe(hrefs.length);
    }
  });
});

describe("needsAttention (the My Students flags)", () => {
  const base = { openHelp: 0, overdueHomework: 0, openCatchUps: 0, readyToPromote: false, absentLast: false };
  it("is true for help, overdue homework or a missed last session", () => {
    expect(needsAttention(studentFlags({ ...base, openHelp: 1 }))).toBe(true);
    expect(needsAttention(studentFlags({ ...base, overdueHomework: 2 }))).toBe(true);
    expect(needsAttention(studentFlags({ ...base, absentLast: true }))).toBe(true);
  });
  it("is false for good news or information only", () => {
    expect(needsAttention(studentFlags(base))).toBe(false);
    expect(needsAttention(studentFlags({ ...base, readyToPromote: true, openCatchUps: 1 }))).toBe(false);
  });
});

describe("Tutor Home tiles agree with the pages they open", () => {
  const student = (help: number, overdue: number, last: string | null) => ({
    id: `s${help}${overdue}${last}`,
    attendanceRecords: last ? [{ status: last }] : [],
    studentAgeAssessments: [],
    _count: { studentHelpRequests: help, studentHomework: overdue, catchUpPackages: 0 },
  });

  beforeEach(() => {
    vi.clearAllMocks();
    m(prisma.session.findMany).mockResolvedValue([]);
    m(prisma.helpRequest.findMany).mockResolvedValue([]);
    m(prisma.helpRequest.count).mockResolvedValue(0);
    for (const fn of [prisma.ageLessonCompletion.count, prisma.paperWork.count, prisma.homeworkAssignment.count]) m(fn).mockResolvedValue(0);
    m(prisma.studentAgeAssessment.findMany).mockResolvedValue([]);
    m(prisma.user.findMany).mockResolvedValue([]);
  });

  it("today's sessions are the tutor's in their centre; cancelled ones are listed but not counted", async () => {
    m(prisma.session.findMany).mockResolvedValueOnce([
      { id: "a", status: "SCHEDULED" },
      { id: "b", status: "CANCELLED" },
    ]);
    const d = await getTutorMyDayData("t1", "c1");
    expect(m(prisma.session.findMany).mock.calls[0][0].where).toMatchObject({ tutorId: "t1", centreId: "c1" });
    expect(d.todaySessions).toHaveLength(2);
    expect(d.stats.sessionsToday).toBe(1);
  });

  it("help requests: the true open total, held to the centre like the help inbox", async () => {
    m(prisma.helpRequest.count).mockResolvedValue(27);
    const d = await getTutorMyDayData("t1", "c1");
    expect(d.stats.activeHelpRequests).toBe(27);
    const where = m(prisma.helpRequest.count).mock.calls[0][0].where;
    expect(where).toEqual({ centreId: "c1", session: { tutorId: "t1" }, status: { in: [...OPEN_HELP_STATUSES] } });
    expect(m(prisma.helpRequest.findMany).mock.calls[0][0].where).toEqual(where);
  });

  it("to mark: lessons + paper + homework (incl. homework with no course), same as the Marking Queue", async () => {
    // totals: lesson, paper, homework; then the past-48 h counts in the same order
    m(prisma.ageLessonCompletion.count).mockResolvedValueOnce(3).mockResolvedValueOnce(1);
    m(prisma.paperWork.count).mockResolvedValueOnce(2).mockResolvedValueOnce(0);
    m(prisma.homeworkAssignment.count).mockResolvedValueOnce(30).mockResolvedValueOnce(4);
    const d = await getTutorMyDayData("t1", "c1");
    expect(d.stats.pendingMarking).toBe(35);
    expect(d.stats.markingPastSla).toBe(5);
    expect(m(prisma.homeworkAssignment.count).mock.calls[0][0].where).toMatchObject({
      centreId: "c1",
      status: "SUBMITTED",
      OR: [{ assignedById: "t1" }, { course: { teacherId: "t1" } }],
    });
  });

  it("need attention: My Students' flags over the same students as the total", async () => {
    m(prisma.user.findMany).mockResolvedValue([student(1, 0, null), student(0, 2, "PRESENT"), student(0, 0, "ABSENT"), student(0, 0, "PRESENT")]);
    const d = await getTutorMyDayData("t1", "c1");
    expect(d.stats.totalStudents).toBe(4);
    expect(d.stats.studentsNeedingAttention).toBe(3);
  });
});

describe("AUD-performance-4: Home reads only what it shows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m(prisma.session.findMany).mockResolvedValue([]);
    m(prisma.helpRequest.findMany).mockResolvedValue([]);
    m(prisma.helpRequest.count).mockResolvedValue(0);
    for (const fn of [prisma.ageLessonCompletion.count, prisma.paperWork.count, prisma.homeworkAssignment.count]) m(fn).mockResolvedValue(0);
    m(prisma.studentAgeAssessment.findMany).mockResolvedValue([]);
    m(prisma.user.findMany).mockResolvedValue([]);
  });

  it("today's sessions and help requests select no email, metadata or attendance rows", async () => {
    await getTutorMyDayData("t1", "c1");
    for (const q of [m(prisma.session.findMany).mock.calls[0][0], m(prisma.session.findMany).mock.calls[1][0], m(prisma.helpRequest.findMany).mock.calls[0][0]]) {
      expect(q.include).toBeUndefined();
      expect(JSON.stringify(q.select)).not.toMatch(/"(email|avatar|metadata|attendanceRecords)"/);
    }
  });

  it("seat counts come from _count, today and this week", async () => {
    m(prisma.session.findMany)
      .mockResolvedValueOnce([{ id: "a", status: "SCHEDULED", _count: { studentEnrollments: 3 } }])
      .mockResolvedValueOnce([{ startTime: new Date("2026-11-30T05:00:00Z"), _count: { studentEnrollments: 4 } }]);
    const d = await getTutorMyDayData("t1", "c1");
    expect(m(prisma.session.findMany).mock.calls[0][0].select._count).toEqual({ select: { studentEnrollments: true } });
    expect(d.todaySessions[0]._count.studentEnrollments).toBe(3);
    expect(d.weekLoad).toEqual([{ label: "Mon", value: 4 }]);
  });

  it("numeracy runs with the other queries, over the same students (tutorStudentWhere), in the centre", async () => {
    await getTutorMyDayData("t1", "c1");
    // Called even before the student list is known: one round trip, not two.
    const q = m(prisma.studentAgeAssessment.findMany).mock.calls[0][0];
    expect(q.where).toEqual({ centreId: "c1", subject: "MATHEMATICS", student: tutorStudentWhere("t1", "c1") });
  });

  it("a day with no sessions and no students works", async () => {
    const d = await getTutorMyDayData("t1", "c1");
    expect(d.todaySessions).toEqual([]);
    expect(d.stats).toMatchObject({ sessionsToday: 0, totalStudents: 0, studentsNeedingAttention: 0 });
    expect(d.weekLoad).toEqual([]);
  });
});

describe("AUD-performance-4: absence looks back a bounded window", () => {
  const now = new Date("2026-12-12T00:00:00Z");
  it("reads only this tutor's sessions that started in the window, newest first", () => {
    const a = flagCountsSelect("t1", now).attendanceRecords;
    const from = new Date(now.getTime() - ABSENCE_WINDOW_DAYS * 86_400_000);
    expect(a.where).toEqual({ session: { tutorId: "t1", startTime: { gte: from } } });
    expect(a.take).toBe(1);
    expect(a.orderBy).toEqual({ session: { startTime: "desc" } });
  });
  it("a student whose last session with the tutor is outside the window (no row) has no absence flag", () => {
    const flags = flagsFor({ attendanceRecords: [], _count: { studentHelpRequests: 0, studentHomework: 0, catchUpPackages: 0 } }, false);
    expect(flags.map((f) => f.key)).not.toContain("absent");
  });
});

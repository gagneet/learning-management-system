// @featuretrace:help-request — Help-request lifecycle: create (tutor notified), staff transitions + reply, student cancel, timeline.
// Layer: test
// Related: lib/help-requests.ts, app/api/academic/help-requests/route.ts, app/api/academic/help-requests/[id]/route.ts,
//          lib/academic/tutor-actions.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import type { HelpRequestStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { GET, PATCH } from "@/app/api/academic/help-requests/[id]/route";
import { POST } from "@/app/api/academic/help-requests/route";
import { ALLOWED_TRANSITIONS, helpActions, helpTimeline } from "@/lib/help-requests";
import { getTutorMyDayData } from "@/lib/academic/tutor-actions";
import { tutorStudentWhere } from "@/lib/tutor-students";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn(), auditCreate: vi.fn() }));
vi.mock("@/lib/tutoring/work-record", () => ({ recordWork: vi.fn() }));
vi.mock("@/lib/academic/route-helpers", async () => ({
  ...(await vi.importActual<object>("@/lib/academic/route-helpers")),
  centreTimezone: vi.fn().mockResolvedValue("Australia/Sydney"),
}));
vi.mock("@/lib/prisma", () => {
  const client = {
    helpRequest: { findUnique: vi.fn(), updateManyAndReturn: vi.fn(), findFirst: vi.fn(), create: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    studentSessionEnrollment: { findUnique: vi.fn() },
    notification: { create: vi.fn(), updateMany: vi.fn(async () => ({ count: 1 })) },
    $transaction: vi.fn(),
    session: { findMany: vi.fn() },
    homeworkAssignment: { count: vi.fn() },
    ageLessonCompletion: { count: vi.fn() },
    paperWork: { count: vi.fn() },
    studentAgeAssessment: { findMany: vi.fn() },
    user: { findMany: vi.fn(), count: vi.fn(async () => 0) },
    center: { findUnique: vi.fn(async () => ({ settings: null })) }, // the "own students only" switch: off
  };
  client.$transaction.mockImplementation((fn: (tx: typeof client) => unknown) => fn(client));
  return { prisma: client };
});

const m = <T>(fn: T) => fn as unknown as Mock;
const as = (role: string, centerId = "c1", id = `${role}-1`) => m(auth).mockResolvedValue({ user: { id, name: role, role, centerId } });
const patch = (body: object) =>
  PATCH(new NextRequest("http://localhost/api/v1/help-requests/h1", { method: "PATCH", body: JSON.stringify(body) }), {
    params: Promise.resolve({ id: "h1" }),
  });
const post = (body: object) =>
  POST(new NextRequest("http://localhost/api/v1/help-requests", { method: "POST", body: JSON.stringify(body) }));
const existing = (status: HelpRequestStatus, extra: object = {}) =>
  m(prisma.helpRequest.findUnique).mockResolvedValue({
    id: "h1", studentId: "s1", centreId: "c1", status, acknowledgedAt: null, resolvedAt: null, resolvedById: null, responseText: null,
    student: { id: "s1", centerId: "c1" }, ...extra,
  });
const updateData = () => m(prisma.helpRequest.updateManyAndReturn).mock.calls[0][0].data;

beforeEach(() => {
  vi.clearAllMocks();
  existing("PENDING");
  m(prisma.helpRequest.updateManyAndReturn).mockResolvedValue([{ id: "h1" }]);
});

describe("PATCH — negative", () => {
  it("a student cannot resolve, even their own request", async () => {
    as("STUDENT", "c1", "s1");
    expect((await patch({ status: "RESOLVED" })).status).toBe(403);
  });
  it("a student cannot reply", async () => {
    as("STUDENT", "c1", "s1");
    expect((await patch({ responseText: "hi" })).status).toBe(403);
  });
  it("a terminal request cannot be reopened (RESOLVED → IN_PROGRESS is 400)", async () => {
    as("TEACHER");
    existing("RESOLVED");
    expect((await patch({ status: "IN_PROGRESS" })).status).toBe(400);
  });
  it("a teacher from another centre gets 403", async () => {
    as("TEACHER", "c2");
    expect((await patch({ status: "ACKNOWLEDGED" })).status).toBe(403);
  });
  it.each(["FINANCE_ADMIN", "PARENT"])("%s cannot change a request", async (role) => {
    as(role);
    expect((await patch({ status: "ACKNOWLEDGED" })).status).toBe(403);
  });
  it("a reply must be text of reasonable length", async () => {
    as("TEACHER");
    expect((await patch({ responseText: 42 })).status).toBe(400);
    expect((await patch({ responseText: "x".repeat(2001) })).status).toBe(400);
    expect(prisma.helpRequest.updateManyAndReturn).not.toHaveBeenCalled();
  });
  it("nothing to change is 400", async () => {
    as("TEACHER");
    expect((await patch({})).status).toBe(400);
  });
});

describe("GET — centre comes from the request, not the student's current centre", () => {
  const get = () => GET(new NextRequest("http://localhost/api/v1/help-requests/h1"), { params: Promise.resolve({ id: "h1" }) });
  it("staff of the request's centre can read it after the student moved centre", async () => {
    as("TEACHER");
    existing("PENDING", { student: { id: "s1", centerId: "c2", parentId: null } });
    expect((await get()).status).toBe(200);
  });
  it("staff of the student's new centre cannot read the old centre's request (404, AUD-simplify-7)", async () => {
    as("TEACHER", "c2");
    existing("PENDING", { student: { id: "s1", centerId: "c2", parentId: null } });
    expect((await get()).status).toBe(404);
  });
});

describe("PATCH — positive", () => {
  it("'On my way' acknowledges, stamps the time and the helper, and audits", async () => {
    as("TEACHER");
    expect((await patch({ status: "ACKNOWLEDGED" })).status).toBe(200);
    expect(updateData()).toMatchObject({ status: "ACKNOWLEDGED", resolvedById: "TEACHER-1" });
    expect(updateData().acknowledgedAt).toBeInstanceOf(Date);
    expect(auditUpdate).toHaveBeenCalledTimes(1);
  });
  it("'Helping now' straight from waiting also counts as acknowledged (time-to-acknowledge, UX-4)", async () => {
    as("TEACHER");
    expect((await patch({ status: "IN_PROGRESS" })).status).toBe(200);
    expect(updateData()).toMatchObject({ status: "IN_PROGRESS", resolvedById: "TEACHER-1" });
    expect(updateData().acknowledgedAt).toBeInstanceOf(Date);
  });
  it("edge: 'Helping now' after 'On my way' keeps the first acknowledge time", async () => {
    as("TEACHER");
    existing("ACKNOWLEDGED", { acknowledgedAt: new Date("2026-12-01T00:00:00Z") });
    expect((await patch({ status: "IN_PROGRESS" })).status).toBe(200);
    expect(updateData().acknowledgedAt).toBeUndefined();
  });
  it("a reply is saved trimmed", async () => {
    as("TEACHER");
    expect((await patch({ responseText: "  Try drawing it  " })).status).toBe(200);
    expect(updateData().responseText).toBe("Try drawing it");
  });
  it("a student can cancel their own pending request", async () => {
    as("STUDENT", "c1", "s1");
    expect((await patch({ status: "CANCELLED" })).status).toBe(200);
    expect(updateData().status).toBe("CANCELLED");
  });
});

describe("PATCH — edge", () => {
  it("double-tap 'Helped' is a 200 no-op: nothing written, resolvedAt kept", async () => {
    as("TEACHER");
    existing("RESOLVED", { resolvedAt: new Date("2026-12-01T01:00:00Z") });
    expect((await patch({ status: "RESOLVED" })).status).toBe(200);
    expect(prisma.helpRequest.updateManyAndReturn).not.toHaveBeenCalled();
    expect(auditUpdate).not.toHaveBeenCalled();
  });
  it("a late reply on a resolved request is allowed", async () => {
    as("TEACHER");
    existing("RESOLVED");
    expect((await patch({ responseText: "Answer for next time" })).status).toBe(200);
    expect(updateData()).toEqual({ responseText: "Answer for next time", resolvedById: "TEACHER-1" });
  });
  it("a missing request (e.g. its session was deleted) is 404, not 500", async () => {
    as("TEACHER");
    m(prisma.helpRequest.findUnique).mockResolvedValue(null);
    expect((await patch({ status: "RESOLVED" })).status).toBe(404);
  });
});

describe("POST — tutor is notified", () => {
  beforeEach(() => {
    as("STUDENT", "c1", "s1");
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValue({
      studentId: "s1", centreId: "c1", session: { id: "sess1", title: "Maths", status: "LIVE", tutorId: "t1" },
    });
    m(prisma.helpRequest.findFirst).mockResolvedValue(null);
    m(prisma.helpRequest.create).mockResolvedValue({ id: "h9", sessionId: "sess1", student: { id: "s1", name: "Sam" } });
  });

  it("creates exactly one notification for the session tutor, linking to the detail page", async () => {
    expect((await post({ sessionEnrollmentId: "e1", helpText: "stuck" })).status).toBe(201);
    expect(prisma.notification.create).toHaveBeenCalledTimes(1);
    expect(m(prisma.notification.create).mock.calls[0][0].data).toMatchObject({
      userId: "t1", type: "HELP_REQUEST", link: "/dashboard/tutor/help/h9",
    });
    expect(m(prisma.notification.create).mock.calls[0][0].data.message).toContain("Sam");
  });

  it("a failed notification does not fail the request", async () => {
    m(prisma.notification.create).mockRejectedValue(new Error("down"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await post({ sessionEnrollmentId: "e1" })).status).toBe(201);
  });

  it("D1 negative: a student's priority is ignored — the request is MEDIUM", async () => {
    expect((await post({ sessionEnrollmentId: "e1", priority: "URGENT" })).status).toBe(201);
    expect(m(prisma.helpRequest.create).mock.calls[0][0].data.priority).toBe("MEDIUM");
  });

  it("D1 edge: a student's junk priority is not an error either", async () => {
    expect((await post({ sessionEnrollmentId: "e1", priority: "NOPE" })).status).toBe(201);
  });

  it("positive: exercise context is saved when the exercise is in this enrolment's plan", async () => {
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValue({
      studentId: "s1", centreId: "c1", session: { id: "sess1", title: "Maths", status: "LIVE", tutorId: "t1" }, planItems: [{ exerciseId: "ex1" }],
    });
    expect((await post({ sessionEnrollmentId: "e1", exerciseId: "ex1" })).status).toBe(201);
    expect(m(prisma.helpRequest.create).mock.calls[0][0].data.exerciseId).toBe("ex1");
  });

  it("negative: an exercise outside the plan is ignored, not saved", async () => {
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValue({
      studentId: "s1", centreId: "c1", session: { id: "sess1", title: "Maths", status: "LIVE", tutorId: "t1" }, planItems: [{ exerciseId: "ex1" }],
    });
    expect((await post({ sessionEnrollmentId: "e1", exerciseId: "someone-elses" })).status).toBe(201);
    expect(m(prisma.helpRequest.create).mock.calls[0][0].data.exerciseId).toBeUndefined();
  });

  it("WF-3a negative: no help request once the tutor has ended the session for this student", async () => {
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValue({
      studentId: "s1", centreId: "c1", endedAt: new Date(), session: { id: "sess1", title: "Maths", status: "LIVE", tutorId: "t1" },
    });
    expect((await post({ sessionEnrollmentId: "e1" })).status).toBe(409);
    expect(prisma.helpRequest.create).not.toHaveBeenCalled();
  });

  it("no notification when the request is refused (already one open)", async () => {
    m(prisma.helpRequest.findFirst).mockResolvedValue({ id: "h1" });
    expect((await post({ sessionEnrollmentId: "e1" })).status).toBe(409);
    expect(prisma.notification.create).not.toHaveBeenCalled();
  });
});

describe("helpActions — buttons come from the transition table", () => {
  it("staff get the forward steps, never Cancel", () => {
    expect(helpActions("PENDING", "TEACHER")).toEqual(["ACKNOWLEDGED", "IN_PROGRESS", "RESOLVED"]);
    expect(helpActions("IN_PROGRESS", "CENTER_SUPERVISOR")).toEqual(["RESOLVED"]);
  });
  it("students only get Cancel, and only while open", () => {
    expect(helpActions("ACKNOWLEDGED", "STUDENT")).toEqual(["CANCELLED"]);
    expect(helpActions("RESOLVED", "STUDENT")).toEqual([]);
  });
  it("other roles and terminal states get nothing", () => {
    expect(helpActions("PENDING", "PARENT")).toEqual([]);
    expect(helpActions("PENDING", "FINANCE_ADMIN")).toEqual([]);
    expect(helpActions("CANCELLED", "TEACHER")).toEqual([]);
  });
  it("terminal states have no transitions", () => {
    expect(ALLOWED_TRANSITIONS.RESOLVED).toEqual([]);
    expect(ALLOWED_TRANSITIONS.CANCELLED).toEqual([]);
  });
});

describe("helpTimeline", () => {
  const base = { createdAt: new Date("2026-12-01T00:00:00Z"), acknowledgedAt: null, resolvedAt: null, student: { name: "Sam" } };
  const ev = (status: string, at: string, by: string) => ({ userName: by, createdAt: new Date(at), afterState: { status } });

  it("each step says when and by whom, from the audit trail", () => {
    const t = helpTimeline({ ...base, status: "RESOLVED" }, [
      ev("ACKNOWLEDGED", "2026-12-01T00:01:00Z", "Tess"),
      ev("IN_PROGRESS", "2026-12-01T00:02:00Z", "Tess"),
      ev("RESOLVED", "2026-12-01T00:05:00Z", "Tess"),
    ]);
    expect(t.map((s) => [s.status, s.by, s.at?.toISOString() ?? null])).toEqual([
      ["PENDING", "Sam", "2026-12-01T00:00:00.000Z"],
      ["ACKNOWLEDGED", "Tess", "2026-12-01T00:01:00.000Z"],
      ["IN_PROGRESS", "Tess", "2026-12-01T00:02:00.000Z"],
      ["RESOLVED", "Tess", "2026-12-01T00:05:00.000Z"],
    ]);
  });
  it("steps not reached have no time; reply-only audit rows are ignored", () => {
    const t = helpTimeline({ ...base, status: "ACKNOWLEDGED" }, [
      { userName: "Tess", createdAt: new Date(), afterState: { responseText: "hi" } },
    ]);
    expect(t.map((s) => s.at === null)).toEqual([false, true, true, true]);
  });
  it("falls back to the row's own timestamps when there is no audit row", () => {
    const at = new Date("2026-12-01T00:03:00Z");
    const t = helpTimeline({ ...base, status: "RESOLVED", acknowledgedAt: at, resolvedAt: at }, []);
    expect(t[1].at).toEqual(at);
    expect(t[3].at).toEqual(at);
    expect(t[2].at).toBeNull(); // went straight from acknowledged to helped
  });
  it("a cancelled request ends in Cancelled, not Helped", () => {
    const t = helpTimeline({ ...base, status: "CANCELLED" }, [ev("CANCELLED", "2026-12-01T00:01:00Z", "Sam")]);
    expect(t.at(-1)).toMatchObject({ status: "CANCELLED", by: "Sam" });
  });
});

describe("My Day help list (D1: students don't set priority)", () => {
  it("orders by wait time, oldest first — not by priority", async () => {
    for (const fn of [prisma.session.findMany, prisma.helpRequest.findMany, prisma.studentAgeAssessment.findMany, prisma.user.findMany]) {
      m(fn).mockResolvedValue([]);
    }
    for (const fn of [prisma.helpRequest.count, prisma.homeworkAssignment.count, prisma.ageLessonCompletion.count, prisma.paperWork.count]) m(fn).mockResolvedValue(0);
    await getTutorMyDayData("t1", "c1");
    expect(m(prisma.helpRequest.findMany).mock.calls[0][0].orderBy).toEqual({ createdAt: "asc" });
  });
});

describe("My Day charts (redesign)", () => {
  beforeEach(() => {
    for (const fn of [prisma.session.findMany, prisma.helpRequest.findMany, prisma.studentAgeAssessment.findMany, prisma.user.findMany]) {
      m(fn).mockReset().mockResolvedValue([]);
    }
    for (const fn of [prisma.helpRequest.count, prisma.homeworkAssignment.count, prisma.ageLessonCompletion.count, prisma.paperWork.count]) m(fn).mockResolvedValue(0);
  });

  it("returns this week's students per session and the centre's timezone", async () => {
    m(prisma.session.findMany)
      .mockResolvedValueOnce([]) // today
      .mockResolvedValueOnce([
        { startTime: new Date("2026-11-30T05:00:00Z"), studentEnrollments: [{ studentId: "a" }, { studentId: "b" }] },
      ]);
    const d = await getTutorMyDayData("t1", "c1");
    const week = m(prisma.session.findMany).mock.calls[1][0];
    expect(week.where).toMatchObject({ tutorId: "t1", centreId: "c1", status: { not: "CANCELLED" } });
    expect(d.weekLoad).toEqual([{ label: "Mon", value: 2 }]);
    expect(d.timeZone).toBe("Australia/Sydney");
  });

  it("level vs age reads numeracy placements for the tutor's students, in the tutor's centre", async () => {
    // The tutor's students come from tutorStudentWhere (course enrolments or sessions), the same list as My Students.
    const row = (id: string) => ({ id, attendanceRecords: [], _count: { studentHelpRequests: 0, studentHomework: 0, catchUpPackages: 0 } });
    m(prisma.user.findMany).mockResolvedValue([row("s1"), row("s2")]);
    m(prisma.studentAgeAssessment.findMany).mockResolvedValue([
      { student: { name: "Leo", dateOfBirth: new Date("2016-12-01T00:00:00Z") }, currentAge: { ageYear: 8, ageMonth: 8 } },
    ]);
    const d = await getTutorMyDayData("t1", "c1");
    const q = m(prisma.studentAgeAssessment.findMany).mock.calls[0][0];
    expect(q.where).toMatchObject({ centreId: "c1", subject: "MATHEMATICS" });
    expect([...q.where.studentId.in].sort()).toEqual(["s1", "s2"]);
    expect(m(prisma.user.findMany).mock.calls[0][0].where).toEqual(tutorStudentWhere("t1", "c1"));
    expect(d.stats.totalStudents).toBe(2);
    expect(d.levelGaps).toHaveLength(1);
    expect(d.levelGaps[0].label).toBe("Leo");
    expect(d.levelGaps[0].value).toBeLessThan(-1);
  });
});

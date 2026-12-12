// @featuretrace:parent-absence — WF-14b: a parent says the child will be late or will join online (hybrid sessions with a link):
// a PENDING record with the notice (no catch-up), the tutor is told and sees a chip; any of the three can be taken back.
// Layer: test
// Data flow: POST/DELETE /api/v1/absences (mocked Prisma) → validateAbsence / noticeLabel → AttendanceRecord.parentNotice → notification → audit (centre-scoped)
// Related: app/api/v1/absences/route.ts
//          lib/absences.ts
//          lib/parent-session.ts
//          lib/tutoring/run-sheet.ts
import type { Mock } from "vitest";
import type * as RouteHelpers from "@/lib/academic/route-helpers";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { ensureCatchUpForAbsence } from "@/lib/catchups";
import { DELETE, POST } from "@/app/api/v1/absences/route";
import { canJoinOnline, noticeLabel, validateAbsence } from "@/lib/absences";
import { childDetail, withdrawCheck, type ChildInput } from "@/lib/parent-session";
import { rosterRows, runSheetChecks, type RunSheetSession } from "@/lib/tutoring/run-sheet";
import { sessionRows } from "@/lib/parent-sessions";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReportAbsenceButton from "@/components/parent/ReportAbsenceButton";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));
vi.mock("@/lib/catchups", () => ({ ensureCatchUpForAbsence: vi.fn(async () => ({ id: "cu1" })), withdrawCatchUpForAttendance: vi.fn(async () => null) }));
vi.mock("@/lib/academic/route-helpers", async (orig) => ({
  ...((await orig()) as typeof RouteHelpers),
  centreTimezone: vi.fn(async () => "Australia/Sydney"),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findFirst: vi.fn() }, // the own-child check: studentReadWhere (AUD-simplify-7)
    studentSessionEnrollment: { findUnique: vi.fn() },
    attendanceRecord: { findUnique: vi.fn(), upsert: vi.fn(), update: vi.fn(), delete: vi.fn() },
    catchUpPackage: { count: vi.fn(async () => 0) },
    notification: { create: vi.fn() },
  },
}));

const m = (f: unknown) => f as Mock;
const START = new Date("2027-03-03T05:00:00Z"); // Wed 3 Mar 2027, 4:00 pm Sydney (AEDT)
const as = () => m(auth).mockResolvedValueOnce({ user: { id: "p1", role: "PARENT", centerId: "c1", name: "Rina Patel" } });
const req = (method: string, body: unknown) =>
  new NextRequest("http://x/api/v1/absences", { method, body: JSON.stringify(body), headers: { "x-real-ip": "203.0.113.9" } });
const session = (over: Record<string, unknown> = {}) => ({
  id: "se1", title: "Maths", status: "SCHEDULED", startTime: START, centreId: "c1", tutorId: "t1", sessionMode: "HYBRID", meetingLink: "https://meet/x", ...over,
});
const B = { sessionId: "se1", studentId: "s1" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-03-01T00:00:00Z"));
  m(prisma.user.findFirst).mockResolvedValue({ id: "s1", name: "Aarav Patel", role: "STUDENT", parentId: "p1" });
  m(prisma.studentSessionEnrollment.findUnique).mockResolvedValue({ session: session() });
  m(prisma.attendanceRecord.findUnique).mockResolvedValue(null);
  m(prisma.attendanceRecord.upsert).mockImplementation(async ({ create }: { create: Record<string, unknown> }) => ({ id: "att1", ...create }));
});
afterEach(() => vi.useRealTimers());

describe("validateAbsence: kinds", () => {
  it("absent is the default; late takes optional whole minutes 5–120; only late takes minutes", () => {
    expect(validateAbsence(B)).toMatchObject({ ok: true, value: { kind: "ABSENT", lateMinutes: null } });
    expect(validateAbsence({ ...B, kind: "LATE" })).toMatchObject({ ok: true, value: { kind: "LATE", lateMinutes: null } });
    expect(validateAbsence({ ...B, kind: "LATE", lateMinutes: 15 })).toMatchObject({ ok: true, value: { lateMinutes: 15 } });
    expect(validateAbsence({ ...B, kind: "ONLINE" })).toMatchObject({ ok: true, value: { kind: "ONLINE" } });
    for (const bad of [4, 121, 12.5, "15"]) expect(validateAbsence({ ...B, kind: "LATE", lateMinutes: bad }).ok).toBe(false);
    expect(validateAbsence({ ...B, lateMinutes: 15 }).ok).toBe(false);
    expect(validateAbsence({ ...B, kind: "EARLY" }).ok).toBe(false);
  });
});

describe("noticeLabel / canJoinOnline", () => {
  it("words the chip; nothing once the student is marked absent or excused", () => {
    expect(noticeLabel({ status: "PENDING", parentNotice: "LATE", lateMinutes: 15 })).toBe("Late ~15 min");
    expect(noticeLabel({ status: "PENDING", parentNotice: "LATE", lateMinutes: null })).toBe("Running late");
    expect(noticeLabel({ status: "PRESENT", parentNotice: "ONLINE", lateMinutes: null })).toBe("Joining online");
    expect(noticeLabel({ status: "ABSENT", parentNotice: "LATE", lateMinutes: 10 })).toBeNull();
    expect(noticeLabel({ status: "PENDING", parentNotice: null, lateMinutes: null })).toBeNull();
    expect(noticeLabel(null)).toBeNull();
  });
  it("joining online is only for a hybrid session with a link", () => {
    expect(canJoinOnline({ sessionMode: "HYBRID", meetingLink: "https://x" })).toBe(true);
    expect(canJoinOnline({ sessionMode: "HYBRID", meetingLink: null })).toBe(false);
    expect(canJoinOnline({ sessionMode: "PHYSICAL", meetingLink: "https://x" })).toBe(false);
  });
});

describe("POST /api/v1/absences: late / online", () => {
  it("late: a PENDING record with the notice, no catch-up, tutor told the expected arrival in centre time, audited", async () => {
    as();
    const res = await POST(req("POST", { ...B, kind: "LATE", lateMinutes: 15, reason: "Swimming" }));
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ status: "PENDING", notice: "LATE", attendanceId: "att1", catchUpPackageId: null });
    const call = m(prisma.attendanceRecord.upsert).mock.calls[0][0];
    expect(call.create).toMatchObject({ status: "PENDING", parentNotice: "LATE", lateMinutes: 15, centreId: "c1", notes: "Reported by parent: Swimming" });
    expect(call.update).toMatchObject({ parentNotice: "LATE", lateMinutes: 15 });
    expect(call.create.location).toBeNull();
    expect(call.update.location).toBeNull(); // review: changing ONLINE → LATE must not leave the student grouped Online
    expect(ensureCatchUpForAbsence).not.toHaveBeenCalled();
    const note = m(prisma.notification.create).mock.calls[0][0].data;
    expect(note).toMatchObject({ userId: "t1", type: "ATTENDANCE_NOTICE", link: "/dashboard/tutor/sessions/se1" });
    expect(note.message).toContain("Aarav Patel");
    expect(note.message).toContain("4:15 pm");
    expect(createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UPDATE", resourceType: "AttendanceRecord", resourceId: "att1", centreId: "c1", ipAddress: "203.0.113.9" }),
    );
  });

  it("online: pre-sets the register place to ONLINE", async () => {
    as();
    expect((await POST(req("POST", { ...B, kind: "ONLINE" }))).status).toBe(201);
    const call = m(prisma.attendanceRecord.upsert).mock.calls[0][0];
    expect(call.create).toMatchObject({ status: "PENDING", parentNotice: "ONLINE", lateMinutes: null, location: "ONLINE" });
    expect(call.update).toMatchObject({ parentNotice: "ONLINE", location: "ONLINE" });
    expect(ensureCatchUpForAbsence).not.toHaveBeenCalled();
  });

  it("negative: online for a room-only session or one without a link → 409", async () => {
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValueOnce({ session: session({ sessionMode: "PHYSICAL" }) });
    as();
    expect((await POST(req("POST", { ...B, kind: "ONLINE" }))).status).toBe(409);
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValueOnce({ session: session({ meetingLink: null }) });
    as();
    expect((await POST(req("POST", { ...B, kind: "ONLINE" }))).status).toBe(409);
    expect(prisma.attendanceRecord.upsert).not.toHaveBeenCalled();
  });

  it("negative: late when the child is already reported absent (or marked) → 409; after the start → 409; bad minutes → 400", async () => {
    m(prisma.attendanceRecord.findUnique).mockResolvedValueOnce({ id: "att1", status: "ABSENT", parentNotice: null });
    as();
    expect((await POST(req("POST", { ...B, kind: "LATE" }))).status).toBe(409);
    vi.setSystemTime(new Date(START.getTime() + 60_000));
    as();
    expect((await POST(req("POST", { ...B, kind: "LATE" }))).status).toBe(409);
    as();
    expect((await POST(req("POST", { ...B, kind: "LATE", lateMinutes: 500 }))).status).toBe(400);
    expect(prisma.attendanceRecord.upsert).not.toHaveBeenCalled();
  });

  it("negative: another family's child → 404", async () => {
    m(prisma.user.findFirst).mockResolvedValueOnce(null); // another family's child
    as();
    expect((await POST(req("POST", { ...B, kind: "LATE" }))).status).toBe(404);
  });

  it("edge: absent over a late notice clears the notice and the place", async () => {
    m(prisma.attendanceRecord.findUnique).mockResolvedValueOnce({ id: "att1", status: "PENDING", parentNotice: "ONLINE" });
    as();
    expect((await POST(req("POST", B))).status).toBe(201);
    expect(m(prisma.attendanceRecord.upsert).mock.calls[0][0].update).toMatchObject({ status: "ABSENT", parentNotice: null, lateMinutes: null, location: null });
    expect(ensureCatchUpForAbsence).toHaveBeenCalledWith("att1");
  });
});

describe("DELETE /api/v1/absences: a notice", () => {
  it("positive: takes back a late notice before the start: the PENDING record goes, the tutor is told", async () => {
    m(prisma.attendanceRecord.findUnique).mockResolvedValueOnce({ id: "att1", status: "PENDING", notes: "Reported by parent", parentNotice: "LATE", lateMinutes: 15 });
    as();
    const res = await DELETE(req("DELETE", B));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ withdrawn: true, catchUpWithdrawn: false, recordRemoved: true });
    expect(prisma.attendanceRecord.delete).toHaveBeenCalledWith({ where: { id: "att1" } });
    expect(m(prisma.notification.create).mock.calls[0][0].data).toMatchObject({ userId: "t1", type: "ATTENDANCE_NOTICE" });
    expect(createAuditLog).toHaveBeenCalledWith(expect.objectContaining({ action: "DELETE", beforeState: expect.objectContaining({ parentNotice: "LATE" }) }));
  });

  it("withdrawCheck: a notice may be taken back until the start; a marked record may not", () => {
    const s = { status: "SCHEDULED" as const, startTime: START };
    const before = new Date(START.getTime() - 60_000);
    expect(withdrawCheck(s, { status: "PENDING", notes: null, parentNotice: "ONLINE" }, before, "p1")).toEqual({ ok: true });
    expect(withdrawCheck(s, { status: "PENDING", notes: null, parentNotice: null }, before, "p1").ok).toBe(false);
    expect(withdrawCheck(s, { status: "PENDING", notes: null, parentNotice: "LATE" }, new Date(START.getTime() + 1), "p1").ok).toBe(false);
  });
});

describe("what the parent and the tutor see", () => {
  const child = (attendance: ChildInput["attendance"]): ChildInput => ({
    enrollmentId: "e1", studentId: "s1", name: "Jane Johnson", attendance, planItems: [], outcomes: [], notes: [], report: null,
  });
  it("parent session page: the notice is reported and can be taken back, not reported again", () => {
    const d = childDetail(child({ status: "PENDING", notes: "Reported by parent", parentNotice: "LATE", lateMinutes: 15 }), "upcoming", "Australia/Sydney", "p1");
    expect(d).toMatchObject({ canReport: false, canWithdraw: true, notice: "Late ~15 min", attendance: { label: "Late ~15 min reported" } });
  });
  it("parent sessions list: notice and the online option", () => {
    const [r] = sessionRows(
      [{ id: "se1", title: "Maths", startTime: START, status: "SCHEDULED", sessionMode: "HYBRID", meetingLink: "https://x", tutorName: "T", attendance: "PENDING", parentNotice: "ONLINE", lateMinutes: null }],
      new Date("2027-03-01T00:00:00Z"),
      "Australia/Sydney",
    );
    expect(r).toMatchObject({ reported: false, notice: "Joining online", online: true });
  });
  it("Today's Sessions: the roster carries the chip and a 'Told us' line lists the notices", () => {
    const s: RunSheetSession = {
      id: "s1", title: "Maths", status: "SCHEDULED", sessionMode: "HYBRID", physicalLocation: null, meetingLink: "https://x",
      startTime: START, endTime: null, duration: 60, maxStudents: null,
      studentEnrollments: ["Ava", "Ben"].map((n) => ({ id: `e-${n}`, student: { id: n, name: n }, planItems: [], _count: { paperWork: 0 }, endedAt: null, wrapUpAt: null })),
      attendanceRecords: [
        { studentId: "Ava", status: "PENDING", parentNotice: "LATE", lateMinutes: 15 },
        { studentId: "Ben", status: "PENDING", parentNotice: "ONLINE", lateMinutes: null },
      ],
    };
    expect(rosterRows(s, new Set()).map((r) => r.notice)).toEqual(["Late ~15 min", "Joining online"]);
    expect(runSheetChecks(s, new Set(), new Date("2027-03-01T00:00:00Z")).find((c) => c.key === "notices")).toMatchObject({
      tone: "info",
      label: "Told us: Ava late ~15 min · Ben joining online",
    });
  });

  it("parent button: once a notice is given it says so instead of offering the dialog", () => {
    const props = { sessionId: "se1", studentId: "s1", childName: "Jane", sessionLabel: "Wed 3 Mar · Maths", reported: false };
    const html = renderToStaticMarkup(createElement(ReportAbsenceButton, { ...props, notice: "Late ~15 min" }));
    expect(html).toContain("Late ~15 min reported");
    expect(html).not.toContain("Absent or late?");
  });
});

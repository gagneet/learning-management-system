// @featuretrace:parent-absence — A parent reports their child absent from an upcoming session: attendance ABSENT, catch-up, tutor told, audited.
// Layer: test
// Data flow: POST /api/v1/absences (mocked Prisma) → AttendanceRecord ABSENT → catch-up → notification → audit (centre-scoped)
// Related: app/api/v1/absences/route.ts
//          lib/absences.ts
import type { Mock } from "vitest";
import type * as RouteHelpers from "@/lib/academic/route-helpers";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { ensureCatchUpForAbsence } from "@/lib/catchups";
import { POST } from "@/app/api/v1/absences/route";
import { absenceNote, validateAbsence } from "@/lib/absences";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));
vi.mock("@/lib/catchups", () => ({ ensureCatchUpForAbsence: vi.fn(async () => ({ id: "cu1" })) }));
vi.mock("@/lib/academic/route-helpers", async (orig) => ({
  ...((await orig()) as typeof RouteHelpers),
  centreTimezone: vi.fn(async () => "Australia/Sydney"),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findFirst: vi.fn() }, // the own-child check: studentReadWhere (AUD-simplify-7)
    studentSessionEnrollment: { findUnique: vi.fn() },
    attendanceRecord: { findUnique: vi.fn(), upsert: vi.fn() },
    notification: { create: vi.fn() },
  },
}));

const m = (f: unknown) => f as Mock;
const DAY = 86_400_000;
const as = (role = "PARENT", id = "p1") => m(auth).mockResolvedValueOnce({ user: { id, role, centerId: "c1", name: "Rina Patel" } });
const post = (body: unknown) =>
  new NextRequest("http://x/api/v1/absences", { method: "POST", body: JSON.stringify(body), headers: { "x-forwarded-for": "203.0.113.9" } });
const student = (over: Record<string, unknown> = {}) =>
  m(prisma.user.findFirst).mockResolvedValueOnce({ id: "s1", name: "Aarav Patel", role: "STUDENT", parentId: "p1", centerId: "c1", ...over });
const enrolled = (over: Record<string, unknown> = {}) =>
  m(prisma.studentSessionEnrollment.findUnique).mockResolvedValueOnce({
    session: { id: "se1", title: "Maths & Reading", status: "SCHEDULED", startTime: new Date(Date.now() + 3 * DAY), centreId: "c1", tutorId: "t1", ...over },
  });
const BODY = { sessionId: "se1", studentId: "s1", reason: "Dentist appointment" };

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.attendanceRecord.findUnique).mockResolvedValue(null);
  m(prisma.attendanceRecord.upsert).mockImplementation(async ({ create }: { create: Record<string, unknown> }) => ({ id: "att1", ...create }));
});

describe("validateAbsence / absenceNote", () => {
  it("needs a session and a student; the reason is optional and short", () => {
    expect(validateAbsence({ sessionId: "a", studentId: "b" })).toEqual({ ok: true, value: { sessionId: "a", studentId: "b", reason: null, kind: "ABSENT", lateMinutes: null } });
    expect(validateAbsence({ sessionId: "a", studentId: "b", reason: "  sick " })).toMatchObject({ ok: true, value: { reason: "sick" } });
    expect(validateAbsence({ studentId: "b" }).ok).toBe(false);
    expect(validateAbsence({ sessionId: "a", studentId: "b", reason: "x".repeat(301) }).ok).toBe(false);
  });
  it("writes the note the tutor sees on the register", () => {
    expect(absenceNote("Dentist")).toBe("Reported by parent: Dentist");
    expect(absenceNote(null)).toBe("Reported by parent");
  });
});

describe("POST /api/v1/absences", () => {
  it("a parent reports their child absent: ABSENT record, catch-up, tutor notified, audited", async () => {
    as();
    student();
    enrolled();
    const res = await POST(post(BODY));
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ status: "ABSENT", alreadyReported: false, catchUpPackageId: "cu1" });
    expect(prisma.attendanceRecord.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { sessionId_studentId: { sessionId: "se1", studentId: "s1" } },
        create: expect.objectContaining({ status: "ABSENT", centreId: "c1", notes: "Reported by parent: Dentist appointment", markedById: "p1" }),
        update: expect.objectContaining({ status: "ABSENT", notes: "Reported by parent: Dentist appointment" }),
      }),
    );
    expect(ensureCatchUpForAbsence).toHaveBeenCalledWith("att1");
    const note = m(prisma.notification.create).mock.calls[0][0].data;
    expect(note).toMatchObject({ userId: "t1", type: "ABSENCE_REPORTED", link: "/dashboard/tutor/sessions/se1" });
    expect(note.message).toContain("Aarav Patel");
    expect(note.message).toContain("Maths & Reading");
    expect(createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UPDATE", resourceType: "AttendanceRecord", resourceId: "att1", centreId: "c1", userId: "p1" }),
    );
  });

  it("is idempotent: reporting again changes nothing and tells the tutor only once", async () => {
    m(prisma.attendanceRecord.findUnique).mockResolvedValueOnce({ id: "att1", status: "ABSENT" });
    m(ensureCatchUpForAbsence).mockResolvedValueOnce(null);
    as();
    student();
    enrolled();
    const res = await POST(post(BODY));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: "ABSENT", alreadyReported: true });
    expect(prisma.attendanceRecord.upsert).not.toHaveBeenCalled();
    expect(prisma.notification.create).not.toHaveBeenCalled();
    expect(createAuditLog).not.toHaveBeenCalled();
  });

  it("negative: only parents; signed out is 401", async () => {
    m(auth).mockResolvedValueOnce(null);
    expect((await POST(post(BODY))).status).toBe(401);
    for (const role of ["STUDENT", "TEACHER", "CENTER_ADMIN"]) {
      as(role);
      expect((await POST(post(BODY))).status, role).toBe(403);
    }
  });

  it("negative: centreId in the body is refused", async () => {
    as();
    expect((await POST(post({ ...BODY, centreId: "c2" }))).status).toBe(400);
    as();
    expect((await POST(post({ ...BODY, centerId: "c2" }))).status).toBe(400);
    expect(prisma.attendanceRecord.upsert).not.toHaveBeenCalled();
  });

  it("negative: another parent's child is not found", async () => {
    as();
    m(prisma.user.findFirst).mockResolvedValueOnce(null); // not this parent's child
    expect((await POST(post(BODY))).status).toBe(404);
    expect(prisma.attendanceRecord.upsert).not.toHaveBeenCalled();
  });

  it("negative: a student not enrolled in the session is not found", async () => {
    as();
    student();
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValueOnce(null);
    expect((await POST(post(BODY))).status).toBe(404);
    expect(prisma.attendanceRecord.upsert).not.toHaveBeenCalled();
  });

  it("negative: past, started, cancelled or completed sessions can't be reported", async () => {
    for (const over of [
      { startTime: new Date(Date.now() - DAY) },
      { status: "LIVE", startTime: new Date(Date.now() - 60_000) },
      { status: "CANCELLED" },
      { status: "COMPLETED" },
    ]) {
      as();
      student();
      enrolled(over);
      expect((await POST(post(BODY))).status, JSON.stringify(over)).toBe(409);
    }
    expect(prisma.attendanceRecord.upsert).not.toHaveBeenCalled();
    expect(ensureCatchUpForAbsence).not.toHaveBeenCalled();
  });
});

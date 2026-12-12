// @featuretrace:parent-absence — WF-14: a parent withdraws their own absence report ("Jane can come after all") until the session
// starts: the ABSENT record goes, the untouched catch-up is withdrawn, the tutor is told, audited; 409 after the start.
// Layer: test
// Data flow: DELETE /api/v1/absences (mocked Prisma) → withdrawCheck → AttendanceRecord → withdrawCatchUpForAttendance → audit (centre-scoped)
// Related: app/api/v1/absences/route.ts
//          lib/parent-session.ts (withdrawCheck)
//          lib/catchups.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import type * as RouteHelpers from "@/lib/academic/route-helpers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { withdrawCatchUpForAttendance } from "@/lib/catchups";
import { DELETE } from "@/app/api/v1/absences/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));
vi.mock("@/lib/catchups", () => ({ ensureCatchUpForAbsence: vi.fn(), withdrawCatchUpForAttendance: vi.fn() }));
vi.mock("@/lib/academic/route-helpers", async (orig) => ({
  ...((await orig()) as typeof RouteHelpers),
  centreTimezone: vi.fn(async () => "Australia/Sydney"),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findFirst: vi.fn() }, // the own-child check: studentReadWhere (AUD-simplify-7)
    studentSessionEnrollment: { findUnique: vi.fn() },
    attendanceRecord: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
    catchUpPackage: { count: vi.fn() },
    notification: { create: vi.fn() },
  },
}));

const m = (f: unknown) => f as Mock;
const DAY = 86_400_000;
const as = (role = "PARENT", id = "p1") => m(auth).mockResolvedValueOnce({ user: { id, role, centerId: "c1", name: "Robert Johnson" } });
const del = (body: unknown) => new NextRequest("http://x/api/v1/absences", { method: "DELETE", body: JSON.stringify(body) });
const BODY = { sessionId: "se1", studentId: "s1" };
const session = (over: Record<string, unknown> = {}) => ({ id: "se1", title: "Maths", status: "SCHEDULED", startTime: new Date(Date.now() + DAY), centreId: "c1", tutorId: "t1", ...over });

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.user.findFirst).mockResolvedValue({ id: "s1", name: "Jane Johnson", role: "STUDENT", parentId: "p1" });
  m(prisma.studentSessionEnrollment.findUnique).mockResolvedValue({ session: session() });
  m(prisma.attendanceRecord.findUnique).mockResolvedValue({ id: "att1", status: "ABSENT", notes: "Reported by parent: dentist", markedById: "p1" });
  m(prisma.attendanceRecord.update).mockResolvedValue({ id: "att1" });
  m(withdrawCatchUpForAttendance).mockResolvedValue({ id: "cu1", status: "PENDING", studentId: "s1", sessionId: "se1" });
  m(prisma.catchUpPackage.count).mockResolvedValue(0);
});

describe("DELETE /api/v1/absences", () => {
  it("positive: before the start, removes the ABSENT record and its untouched catch-up, tells the tutor, audits", async () => {
    as();
    const res = await DELETE(del(BODY));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ withdrawn: true, catchUpWithdrawn: true, recordRemoved: true });
    expect(prisma.attendanceRecord.update).toHaveBeenCalledWith({ where: { id: "att1" }, data: { status: "PENDING", notes: null } });
    expect(withdrawCatchUpForAttendance).toHaveBeenCalledWith("att1");
    expect(prisma.attendanceRecord.delete).toHaveBeenCalledWith({ where: { id: "att1" } });
    expect(m(prisma.notification.create).mock.calls[0][0].data).toMatchObject({ userId: "t1", type: "ABSENCE_WITHDRAWN", link: "/dashboard/tutor/sessions/se1" });
    expect(createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "DELETE", resourceType: "AttendanceRecord", resourceId: "att1", centreId: "c1", userId: "p1", beforeState: expect.objectContaining({ status: "ABSENT" }) }),
    );
  });

  it("edge: a catch-up the child already started stays, and so does the (now unmarked) record it belongs to", async () => {
    m(withdrawCatchUpForAttendance).mockResolvedValueOnce(null);
    m(prisma.catchUpPackage.count).mockResolvedValueOnce(1);
    as();
    const res = await DELETE(del(BODY));
    expect(await res.json()).toEqual({ withdrawn: true, catchUpWithdrawn: false, recordRemoved: false });
    expect(prisma.attendanceRecord.delete).not.toHaveBeenCalled();
  });

  it("negative: 409 once the session has started (and for an absence the centre recorded)", async () => {
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValueOnce({ session: session({ startTime: new Date(Date.now() - 60_000) }) });
    as();
    expect((await DELETE(del(BODY))).status).toBe(409);
    m(prisma.attendanceRecord.findUnique).mockResolvedValueOnce({ id: "att1", status: "ABSENT", notes: "Phoned in sick" });
    as();
    expect((await DELETE(del(BODY))).status).toBe(409);
    expect(prisma.attendanceRecord.update).not.toHaveBeenCalled();
    expect(withdrawCatchUpForAttendance).not.toHaveBeenCalled();
  });

  it("negative: another family's child or a session the child isn't in is not found; only parents", async () => {
    m(prisma.user.findFirst).mockResolvedValueOnce(null); // another family's child
    as();
    expect((await DELETE(del(BODY))).status).toBe(404);
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValueOnce(null);
    as();
    expect((await DELETE(del(BODY))).status).toBe(404);
    as("TEACHER");
    expect((await DELETE(del(BODY))).status).toBe(403);
    m(auth).mockResolvedValueOnce(null);
    expect((await DELETE(del(BODY))).status).toBe(401);
    as();
    expect((await DELETE(del({ ...BODY, centreId: "c2" }))).status).toBe(400);
    expect(prisma.attendanceRecord.update).not.toHaveBeenCalled();
  });
});

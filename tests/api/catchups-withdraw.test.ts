// @featuretrace:catchups — WF-6: a catch-up made for an absence is withdrawn when the register is corrected to Present or Late, only while untouched.
// Layer: test
// Data flow: tests → lib/catchups.ts (withdrawCatchUpForAttendance) → CatchUpPackage (centre-scoped via the attendance record)
// Related: lib/catchups.ts
//          app/api/academic/attendance/bulk/route.ts
import type { Mock } from "vitest";
import { prisma } from "@/lib/prisma";
import { ensureCatchUpForAbsence, ensureCatchUpsForSessions, withdrawCatchUpForAttendance } from "@/lib/catchups";

vi.mock("@/lib/prisma", () => ({
  prisma: { attendanceRecord: { findUnique: vi.fn(), findMany: vi.fn() }, catchUpPackage: { deleteMany: vi.fn(), create: vi.fn() } },
}));
const m = (f: unknown): Mock => f as Mock;
const pkg = (status: string) => ({ id: "cu1", status, studentId: "st1", sessionId: "s1" });

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.catchUpPackage.deleteMany).mockResolvedValue({ count: 1 });
});

describe("withdrawCatchUpForAttendance", () => {
  it("positive: Late (or Present) with a pending catch-up removes it and returns it", async () => {
    m(prisma.attendanceRecord.findUnique).mockResolvedValue({ status: "LATE", catchUpPackage: pkg("PENDING") });
    expect(await withdrawCatchUpForAttendance("att1")).toEqual(pkg("PENDING"));
    expect(m(prisma.catchUpPackage.deleteMany).mock.calls[0][0]).toEqual({ where: { id: "cu1", status: "PENDING" } });
    m(prisma.attendanceRecord.findUnique).mockResolvedValue({ status: "PRESENT", catchUpPackage: pkg("PENDING") });
    expect(await withdrawCatchUpForAttendance("att1")).not.toBeNull();
  });

  it("positive (WF-14): an absence withdrawn by the parent (record back to not marked) removes the pending catch-up", async () => {
    m(prisma.attendanceRecord.findUnique).mockResolvedValue({ status: "PENDING", catchUpPackage: pkg("PENDING") });
    expect(await withdrawCatchUpForAttendance("att1")).toEqual(pkg("PENDING"));
  });

  it("negative: still Absent, Excused, no catch-up, or no record → nothing is removed", async () => {
    for (const record of [
      { status: "ABSENT", catchUpPackage: pkg("PENDING") },
      { status: "EXCUSED", catchUpPackage: pkg("PENDING") },
      { status: "PRESENT", catchUpPackage: null },
      null,
    ]) {
      m(prisma.attendanceRecord.findUnique).mockResolvedValue(record);
      expect(await withdrawCatchUpForAttendance("att1")).toBeNull();
    }
    expect(prisma.catchUpPackage.deleteMany).not.toHaveBeenCalled();
  });

  it("negative: work the student has started, finished or let run overdue is never removed", async () => {
    for (const status of ["IN_PROGRESS", "COMPLETED", "OVERDUE"]) {
      m(prisma.attendanceRecord.findUnique).mockResolvedValue({ status: "LATE", catchUpPackage: pkg(status) });
      expect(await withdrawCatchUpForAttendance("att1")).toBeNull();
    }
    expect(prisma.catchUpPackage.deleteMany).not.toHaveBeenCalled();
  });

  it("edge: the student opened it at the same moment (no row deleted) → null, so nothing is audited", async () => {
    m(prisma.attendanceRecord.findUnique).mockResolvedValue({ status: "LATE", catchUpPackage: pkg("PENDING") });
    m(prisma.catchUpPackage.deleteMany).mockResolvedValue({ count: 0 });
    expect(await withdrawCatchUpForAttendance("att1")).toBeNull();
  });
});

// WF-6: absences marked while the session was LIVE get their catch-up when it ends.
describe("ensureCatchUpsForSessions", () => {
  const absentRecord = (id: string) => ({
    id,
    studentId: `st-${id}`,
    sessionId: "s1",
    centreId: "c1",
    status: "ABSENT",
    catchUpPackage: null,
    session: { title: "Maths", startTime: new Date("2026-12-08T05:00:00Z"), studentEnrollments: [] },
  });

  it("positive: makes one for each absence of the ended sessions that has none, and returns them", async () => {
    m(prisma.attendanceRecord.findMany).mockResolvedValue([{ id: "a1" }, { id: "a2" }]);
    m(prisma.attendanceRecord.findUnique).mockImplementation(({ where }: { where: { id: string } }) => Promise.resolve(absentRecord(where.id)));
    m(prisma.catchUpPackage.create).mockImplementation(({ data }: { data: { attendanceId: string } }) => Promise.resolve({ id: `cu-${data.attendanceId}`, ...data }));
    const made = await ensureCatchUpsForSessions(["s1"]);
    expect(made.map((p) => p.id)).toEqual(["cu-a1", "cu-a2"]);
    expect(m(prisma.attendanceRecord.findMany).mock.calls[0][0].where).toEqual({ sessionId: { in: ["s1"] }, status: "ABSENT", catchUpPackage: null });
  });

  it("negative: no sessions → no query; an absence corrected in between (no longer Absent) gets none", async () => {
    expect(await ensureCatchUpsForSessions([])).toEqual([]);
    expect(prisma.attendanceRecord.findMany).not.toHaveBeenCalled();
    m(prisma.attendanceRecord.findMany).mockResolvedValue([{ id: "a1" }]);
    m(prisma.attendanceRecord.findUnique).mockResolvedValue({ ...absentRecord("a1"), status: "LATE" });
    expect(await ensureCatchUpsForSessions(["s1"])).toEqual([]);
    expect(prisma.catchUpPackage.create).not.toHaveBeenCalled();
  });

  it("edge (AUD-security-9, B-L10): corrected to Late between the read and the create → the new package is withdrawn at once", async () => {
    m(prisma.attendanceRecord.findUnique)
      .mockResolvedValueOnce(absentRecord("a1"))
      .mockResolvedValueOnce({ status: "LATE", catchUpPackage: pkg("PENDING") });
    m(prisma.catchUpPackage.create).mockResolvedValue(pkg("PENDING"));
    expect(await ensureCatchUpForAbsence("a1")).toBeNull();
    expect(prisma.catchUpPackage.deleteMany).toHaveBeenCalledWith({ where: { id: "cu1", status: "PENDING" } });
  });

  it("positive: still Absent after the create → the package stays", async () => {
    m(prisma.attendanceRecord.findUnique)
      .mockResolvedValueOnce(absentRecord("a1"))
      .mockResolvedValueOnce({ status: "ABSENT", catchUpPackage: pkg("PENDING") });
    m(prisma.catchUpPackage.create).mockResolvedValue(pkg("PENDING"));
    expect(await ensureCatchUpForAbsence("a1")).toEqual(pkg("PENDING"));
    expect(prisma.catchUpPackage.deleteMany).not.toHaveBeenCalled();
  });
});

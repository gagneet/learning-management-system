// @featuretrace:catchups — WF-6: a catch-up made for an absence is withdrawn when the register is corrected to Present or Late, only while untouched.
// Layer: test
// Data flow: tests → lib/catchups.ts (withdrawCatchUpForAttendance) → CatchUpPackage (centre-scoped via the attendance record)
// Related: lib/catchups.ts
//          app/api/academic/attendance/bulk/route.ts
import type { Mock } from "vitest";
import { prisma } from "@/lib/prisma";
import { withdrawCatchUpForAttendance } from "@/lib/catchups";

vi.mock("@/lib/prisma", () => ({
  prisma: { attendanceRecord: { findUnique: vi.fn() }, catchUpPackage: { deleteMany: vi.fn() } },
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

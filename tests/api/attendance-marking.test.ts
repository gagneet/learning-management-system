// @featuretrace:attendance-marking — Attendance sheet maths: counts, the save-bar summary and which rows are sent.
// Layer: test
// Related: lib/attendance-marking.ts
import { attendanceRecords, attendanceSummary, summaryLine } from "@/lib/attendance-marking";

describe("attendance marking", () => {
  const sheet = {
    a: { status: "PRESENT" as const, notes: "" },
    b: { status: "ABSENT" as const, notes: "sick" },
    c: { status: "" as const, notes: "" },
    d: { status: "LATE" as const, notes: " 10 min " },
  };

  it("counts each status and the unmarked", () => {
    expect(attendanceSummary(sheet)).toEqual({ total: 4, marked: 3, PRESENT: 1, LATE: 1, ABSENT: 1, EXCUSED: 0 });
  });

  it("sends only marked rows, with trimmed notes or none", () => {
    expect(attendanceRecords(sheet)).toEqual([
      { studentId: "a", status: "PRESENT", notes: undefined },
      { studentId: "b", status: "ABSENT", notes: "sick" },
      { studentId: "d", status: "LATE", notes: "10 min" },
    ]);
  });

  it("says what saving will do, including the catch-ups for absences", () => {
    expect(summaryLine(attendanceSummary(sheet))).toBe("3 of 4 marked · 1 absent, a catch-up will be created");
    expect(summaryLine(attendanceSummary({ a: { status: "ABSENT", notes: "" }, b: { status: "ABSENT", notes: "" } }))).toBe("2 of 2 marked · 2 absent, catch-ups will be created");
    expect(summaryLine(attendanceSummary({ a: { status: "PRESENT", notes: "" } }))).toBe("1 of 1 marked");
  });
});

// @featuretrace:attendance-marking — Pure helpers for the attendance sheet: counts, the save-bar summary, the rows to send.
// Layer: domain
// Data flow: sheet state → attendanceRecords → POST /api/academic/attendance/bulk (ABSENT → ensureCatchUpForAbsence on the server)
// Related: app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx
//          app/api/academic/attendance/bulk/route.ts
// Tests: tests/api/attendance-marking.test.ts
export const MARKABLE = ["PRESENT", "LATE", "ABSENT", "EXCUSED"] as const;
export type AttendanceStatus = (typeof MARKABLE)[number];
export type Sheet = Record<string, { status: AttendanceStatus | ""; notes: string }>;

export function attendanceSummary(sheet: Sheet): { total: number; marked: number } & Record<AttendanceStatus, number> {
  const out = { total: 0, marked: 0, PRESENT: 0, LATE: 0, ABSENT: 0, EXCUSED: 0 };
  for (const { status } of Object.values(sheet)) {
    out.total += 1;
    if (status) {
      out.marked += 1;
      out[status] += 1;
    }
  }
  return out;
}

export function attendanceRecords(sheet: Sheet): { studentId: string; status: AttendanceStatus; notes: string | undefined }[] {
  return Object.entries(sheet).flatMap(([studentId, d]) => (d.status ? [{ studentId, status: d.status, notes: d.notes.trim() || undefined }] : []));
}

export function summaryLine(s: ReturnType<typeof attendanceSummary>): string {
  const base = `${s.marked} of ${s.total} marked`;
  if (s.ABSENT === 0) return base;
  return `${base} · ${s.ABSENT} absent, ${s.ABSENT === 1 ? "a catch-up" : "catch-ups"} will be created`;
}

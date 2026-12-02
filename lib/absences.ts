// @featuretrace:parent-absence — A parent reports their child absent from an upcoming session (dashboard Next session card, Sessions page).
// Layer: domain
// Data flow: ReportAbsenceButton → POST /api/v1/absences → validateAbsence → AttendanceRecord ABSENT (absenceNote) → ensureCatchUpForAbsence → tutor notification + audit (centre-scoped)
// Related: app/api/v1/absences/route.ts
//          components/parent/ReportAbsenceButton.tsx
// Tests: tests/api/parent-absences.test.ts
export const ABSENCE_REASON_MAX = 300;

export type AbsenceInput = { sessionId: string; studentId: string; reason: string | null };

export function validateAbsence(body: Record<string, unknown>): { ok: true; value: AbsenceInput } | { ok: false; error: string } {
  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
  const studentId = typeof body.studentId === "string" ? body.studentId.trim() : "";
  if (!sessionId || !studentId) return { ok: false, error: "Choose a session and a child." };
  if (body.reason !== undefined && body.reason !== null && typeof body.reason !== "string") return { ok: false, error: "The reason must be text." };
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (reason.length > ABSENCE_REASON_MAX) return { ok: false, error: `Keep the reason under ${ABSENCE_REASON_MAX} characters.` };
  return { ok: true, value: { sessionId, studentId, reason: reason || null } };
}

/** The register note the tutor sees. */
export const absenceNote = (reason: string | null): string => (reason ? `Reported by parent: ${reason}` : "Reported by parent");

/** Statuses that mean the child won't be there: the parent's "Report absence" is done. */
export const isAbsent = (status: string | null | undefined): boolean => status === "ABSENT" || status === "EXCUSED";

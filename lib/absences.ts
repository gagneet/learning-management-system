// @featuretrace:parent-absence — A parent reports their child absent from an upcoming session (dashboard Next session card, Sessions page).
// Layer: domain
// Data flow: ReportAbsenceButton → POST /api/v1/absences → validateAbsence → AttendanceRecord ABSENT (absenceNote) → ensureCatchUpForAbsence → tutor notification + audit (centre-scoped)
// Related: app/api/v1/absences/route.ts
//          components/parent/ReportAbsenceButton.tsx
// WF-14b: the same dialog also says "will be late" (optional minutes) or "will join online" (hybrid with a link): AttendanceRecord.parentNotice, status PENDING, no catch-up.
// Tests: tests/api/parent-absences.test.ts, tests/api/parent-absence-notice.test.ts
import type { ParentNotice, SessionMode } from "@prisma/client";

export const ABSENCE_REASON_MAX = 300;
export const LATE_MINUTES_MIN = 5;
export const LATE_MINUTES_MAX = 120;

/** What the parent says: absent (status ABSENT, catch-up), or a notice (status stays PENDING). */
export type AbsenceKind = "ABSENT" | ParentNotice;
const KINDS: readonly AbsenceKind[] = ["ABSENT", "LATE", "ONLINE"];

export type AbsenceInput = { sessionId: string; studentId: string; reason: string | null; kind: AbsenceKind; lateMinutes: number | null };

export function validateAbsence(body: Record<string, unknown>): { ok: true; value: AbsenceInput } | { ok: false; error: string } {
  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
  const studentId = typeof body.studentId === "string" ? body.studentId.trim() : "";
  if (!sessionId || !studentId) return { ok: false, error: "Choose a session and a child." };
  if (body.reason !== undefined && body.reason !== null && typeof body.reason !== "string") return { ok: false, error: "The reason must be text." };
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (reason.length > ABSENCE_REASON_MAX) return { ok: false, error: `Keep the reason under ${ABSENCE_REASON_MAX} characters.` };
  const kind = body.kind ?? "ABSENT";
  if (!KINDS.includes(kind as AbsenceKind)) return { ok: false, error: "Say absent, late or joining online." };
  const minutes = body.lateMinutes ?? null;
  if (minutes !== null && kind !== "LATE") return { ok: false, error: "Minutes late only go with late." };
  if (minutes !== null && (typeof minutes !== "number" || !Number.isInteger(minutes) || minutes < LATE_MINUTES_MIN || minutes > LATE_MINUTES_MAX)) {
    return { ok: false, error: `Minutes late: a whole number from ${LATE_MINUTES_MIN} to ${LATE_MINUTES_MAX}.` };
  }
  return { ok: true, value: { sessionId, studentId, reason: reason || null, kind: kind as AbsenceKind, lateMinutes: minutes } };
}

/** "Joining online instead of in the room" only makes sense for a hybrid session that has an online room. */
export const canJoinOnline = (s: { sessionMode: SessionMode | string; meetingLink: string | null }): boolean => s.sessionMode === "HYBRID" && !!s.meetingLink;

/** The chip's words for a parent's notice ("Late ~15 min", "Joining online"); none once the student is marked absent or excused. */
export function noticeLabel(r: { status?: string | null; parentNotice?: ParentNotice | null; lateMinutes?: number | null } | null | undefined): string | null {
  if (!r?.parentNotice || isAbsent(r.status)) return null;
  if (r.parentNotice === "ONLINE") return "Joining online";
  return r.lateMinutes ? `Late ~${r.lateMinutes} min` : "Running late";
}

/** The register note the tutor sees. */
export const absenceNote = (reason: string | null): string => (reason ? `Reported by parent: ${reason}` : "Reported by parent");

/** Statuses that mean the child won't be there: the parent's "Report absence" is done. */
export const isAbsent = (status: string | null | undefined): boolean => status === "ABSENT" || status === "EXCUSED";

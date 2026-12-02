// @featuretrace:rewards — Tutor stars: specific recognition of effort and strategy, one tap from the console, with a reason.
// Layer: domain
// Data flow: console "Recognise effort" chips / student page → POST /api/v1/tutor-stars → validateStar → TutorStar + XP (TUTOR_RECOGNITION, capped)
// Related: app/api/v1/tutor-stars/route.ts
//          lib/config/gamification.ts
// Tests: tests/api/rewards-mastery.test.ts
import type { StarReason } from "@prisma/client";

/** Effort, strategy and perseverance only (research rule 7: never ability). */
export const STAR_REASONS: { value: StarReason; label: string }[] = [
  { value: "KEPT_TRYING", label: "Kept trying" },
  { value: "GREAT_STRATEGY", label: "Great strategy" },
  { value: "CHECKED_OWN_WORK", label: "Checked own work" },
  { value: "HELPED_GROUP", label: "Helped the group" },
];

export const starLabel = (r: StarReason): string => STAR_REASONS.find((s) => s.value === r)?.label ?? "Star";

export type StarInput = { studentId: string; reason: StarReason; note: string | null; sessionId: string | null };

export function validateStar(body: Record<string, unknown>): { ok: true; value: StarInput } | { ok: false; error: string } {
  const studentId = typeof body.studentId === "string" ? body.studentId : "";
  if (!studentId) return { ok: false, error: "Choose a student." };
  const reason = STAR_REASONS.find((r) => r.value === body.reason)?.value;
  if (!reason) return { ok: false, error: "Choose a reason." };
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (note.length > 300) return { ok: false, error: "Keep the note under 300 characters." };
  const sessionId = typeof body.sessionId === "string" && body.sessionId ? body.sessionId : null;
  return { ok: true, value: { studentId, reason, note: note || null, sessionId } };
}

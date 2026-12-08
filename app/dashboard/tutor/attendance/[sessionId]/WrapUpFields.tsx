"use client";
// @featuretrace:session-wrap-up — Per-student wrap-up fields under the register row: what they did per lesson, the outcome (suggested), a note for the family.
// Layer: frontend
// Data flow: loadWrapUp (page) → these fields → AttendanceMarkingClient → POST /api/academic/sessions/[sessionId]/wrap-up (centre-scoped)
// Related: app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx
//          lib/tutoring/wrap-up.ts
import type { SessionOutcomeKind } from "@prisma/client";
import { FAMILY_NOTE_MAX, OUTCOME_LABEL, OUTCOMES } from "@/lib/tutoring/wrap-up";
import type { WrapUpStudent } from "@/lib/tutoring/wrap-up-load";

export interface OutcomeChoice { outcome: SessionOutcomeKind | ""; reason: string }
export interface WrapUpDraft { lessons: Record<string, OutcomeChoice>; familyNote: string }
export const lessonKey = (ageLessonId: string | null): string => ageLessonId ?? "";

export function initialDraft(st: WrapUpStudent): WrapUpDraft {
  return {
    familyNote: st.familyNote ?? "",
    lessons: Object.fromEntries(
      st.lessons.map((l) => [lessonKey(l.ageLessonId), { outcome: l.saved?.outcome ?? l.suggested ?? "", reason: l.saved?.reason ?? "" }]),
    ),
  };
}

const field = "min-h-11 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-3 dark:border-gray-600 dark:bg-gray-900 dark:text-white";

export function WrapUpFields({ st, draft, absent, onChange }: { st: WrapUpStudent; draft: WrapUpDraft; absent: boolean; onChange: (d: WrapUpDraft) => void }) {
  const setLesson = (key: string, patch: Partial<OutcomeChoice>) =>
    onChange({ ...draft, lessons: { ...draft.lessons, [key]: { ...draft.lessons[key], ...patch } } });
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line-soft bg-paper p-3 dark:bg-gray-800/60" data-testid="wrap-up-fields">
      {!absent && (
        <p className="text-xs text-ink-2 dark:text-gray-300">
          Advance is suggested at {st.rules.passMark}% or more, with computer work done within {st.rules.timeFactor}× its planned time.
        </p>
      )}
      {st.lessons.map((l) => {
        const key = lessonKey(l.ageLessonId);
        const choice = draft.lessons[key];
        const id = `outcome-${st.studentId}-${key || "none"}`;
        return (
          <div key={key} className="flex flex-col gap-2">
            <p className="text-sm text-ink dark:text-white">
              <span className="font-medium">{l.title}</span>
              <span className="ml-2 text-xs text-ink-2 dark:text-gray-300">
                {l.total > 0 ? `${l.done} of ${l.total} done` : "No planned work"}
                {l.score !== null && ` · ${l.score}%`}
                {l.firstTry !== null && l.firstTry !== l.score && ` (first try ${l.firstTry}%)`}
                {l.answersShown > 0 && ` · ${l.answersShown} answer${l.answersShown === 1 ? "" : "s"} shown`}
              </span>
            </p>
            {absent ? (
              <p className="text-xs text-ink-2 dark:text-gray-300">Not assessed: marked absent.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor={id} className="mb-1 block text-xs font-medium text-ink-2 dark:text-gray-300">
                    Next time{l.suggested ? ` (suggested: ${OUTCOME_LABEL[l.suggested]})` : l.total > 0 ? " (waiting for marking)" : ""}
                  </label>
                  <select id={id} value={choice?.outcome ?? ""} onChange={(e) => setLesson(key, { outcome: e.target.value as SessionOutcomeKind | "" })} className={field}>
                    <option value="">Choose…</option>
                    {OUTCOMES.map((o) => (
                      <option key={o} value={o}>{OUTCOME_LABEL[o]}</option>
                    ))}
                  </select>
                </div>
                {choice?.outcome === "REPEAT" && (
                  <div>
                    <label htmlFor={`${id}-reason`} className="mb-1 block text-xs font-medium text-ink-2 dark:text-gray-300">Why repeat?</label>
                    <input id={`${id}-reason`} type="text" maxLength={500} required value={choice.reason} onChange={(e) => setLesson(key, { reason: e.target.value })} className={field} />
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
      <div>
        <label htmlFor={`family-${st.studentId}`} className="mb-1 block text-xs font-medium text-ink-2 dark:text-gray-300">Note for the family (optional)</label>
        <textarea id={`family-${st.studentId}`} rows={2} maxLength={FAMILY_NOTE_MAX} value={draft.familyNote} onChange={(e) => onChange({ ...draft, familyNote: e.target.value })} className={field} />
      </div>
    </div>
  );
}

/** The wrap-up request body, or the first problem to show. Absent students are Not assessed. */
export function wrapUpBody(rows: WrapUpStudent[], drafts: Record<string, WrapUpDraft>, isAbsent: (studentId: string) => boolean): { students: unknown[] } | string {
  const students: unknown[] = [];
  for (const st of rows) {
    const d = drafts[st.studentId];
    const outcomes = [];
    for (const l of st.lessons) {
      const c = d.lessons[lessonKey(l.ageLessonId)];
      if (isAbsent(st.studentId)) {
        outcomes.push({ ageLessonId: l.ageLessonId, outcome: "NOT_ASSESSED" });
        continue;
      }
      if (!c?.outcome) return `Choose what happens next for ${st.name}: ${l.title}`;
      if (c.outcome === "REPEAT" && !c.reason.trim()) return `Say why ${st.name} repeats ${l.title}`;
      outcomes.push({ ageLessonId: l.ageLessonId, outcome: c.outcome, reason: c.reason.trim() || undefined });
    }
    students.push({ studentId: st.studentId, familyNote: d.familyNote.trim() || null, outcomes });
  }
  return { students };
}

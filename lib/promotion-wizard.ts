// @featuretrace:tutor-promotion — The promotion wizard's words: outcome labels and the message the tutor can send the family.
// Layer: domain
// Data flow: POST /api/v1/promotion-tests/[id]/attempts result → outcomeLabel / familyMessage → (optional) POST /api/v1/tutor-notes (EXTERNAL, parents see it)
// Related: app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx
// Tests: tests/api/promotion-wizard.test.ts
export const PROMOTION_STEPS = ["Evidence", "Decision", "Notify family"];

const OUTCOME_LABEL: Record<string, string> = { PROMOTED: "Promoted", LEVEL_SKIPPED: "Level skipped", FAILED: "Not ready yet", BORDERLINE: "Borderline", PENDING: "Waiting for marking" };
export const outcomeLabel = (o: string): string => OUTCOME_LABEL[o] ?? o.charAt(0) + o.slice(1).toLowerCase().replace(/_/g, " ");

const subjectWord = (s: string) => (s === "MATHEMATICS" ? "Maths" : s.charAt(0) + s.slice(1).toLowerCase());

/** A short, plain note for the family; the tutor can edit it before sending. Effort-focused when not promoted. */
export function familyMessage(r: { firstName: string; subject: string; outcome: string; percentage: number; toLevel?: string | null }): string {
  const subj = subjectWord(r.subject);
  const pct = `${Math.round(r.percentage)}%`;
  if (r.outcome === "PROMOTED" || r.outcome === "LEVEL_SKIPPED")
    return `${r.firstName} passed the ${subj} promotion test (${pct}) and has moved up${r.toLevel ? ` to level ${r.toLevel}` : ""}. Well done on the steady work.`;
  if (r.outcome === "BORDERLINE")
    return `${r.firstName} sat the ${subj} promotion test and was close (${pct}). We'll practise the tricky parts in the next sessions and try again soon.`;
  if (r.outcome === "PENDING") return `${r.firstName} sat the ${subj} promotion test. We'll let you know the result once it's marked.`;
  return `${r.firstName} sat the ${subj} promotion test (${pct}). They're not quite ready to move up yet; we'll keep working at this level and try again when they are.`;
}

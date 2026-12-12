// @featuretrace:marking-review — Shows staff exactly what a student answered on each question, against the key.
// Layer: frontend
// Data flow: marking page / homework grade page / assessor queue → reviewAnswers (lib/exercises.ts) → AttemptReview, times in the centre's zone (centre-scoped by the page)
// Related: lib/exercises.ts
//          app/dashboard/tutor/marking/page.tsx
//          app/dashboard/tutor/homework/[id]/page.tsx
//          app/dashboard/assessor/AssessorQueue.tsx
// R2-8: under each answer, the tries it took and whether the answer was shown (ExerciseAttempt.itemSupport).
// @featuretrace:centre-time — Hand-in times on the centre's clock (timeZone prop from the marking pages).
import type { AnswerReview } from "@/lib/exercises";
import { formatInZone } from "@/lib/academic/timezone";

export interface AttemptWork {
  id: string;
  exerciseTitle: string;
  score: number | null;
  maxScore: number;
  submittedAt: string | null;
  review: AnswerReview[];
}

const VERDICT = {
  true: { mark: "✓", label: "Correct", cls: "text-need-ok dark:text-green-400" },
  false: { mark: "✗", label: "Incorrect", cls: "text-need-help dark:text-red-400" },
  null: { mark: "?", label: "Needs your judgement", cls: "text-amber-700 dark:text-amber-400" },
} as const;

/** Staff only: includes the answer key. `timeZone` is the centre's (hand-in times show on its clock). `heading`: one level below the surrounding heading. */
export default function AttemptReview({
  attempts,
  emptyText,
  timeZone,
  heading: H = "h4",
}: {
  attempts: AttemptWork[];
  emptyText: string;
  timeZone: string;
  heading?: "h3" | "h4";
}) {
  if (attempts.length === 0) return <p className="text-sm text-ink-2 dark:text-gray-300">{emptyText}</p>;
  return (
    <div className="space-y-4">
      {attempts.map((a) => (
        <section key={a.id} aria-label={`Answers for ${a.exerciseTitle}`} className="rounded-[14px] border border-line bg-white p-3.5 dark:border-gray-700 dark:bg-gray-800">
          <H className="flex flex-wrap items-baseline justify-between gap-2 text-sm font-semibold text-ink dark:text-white">
            <span>{a.exerciseTitle}</span>
            <span className="font-mono text-xs font-normal text-ink-2 dark:text-gray-300">
              {a.score !== null ? `Auto score ${a.score}/${a.maxScore}` : "Not auto-scored"}
              {a.submittedAt && ` · ${formatInZone(a.submittedAt, timeZone, "dateTime")}`}
            </span>
          </H>
          {a.review.length === 0 ? (
            <p className="mt-2 text-sm text-ink-2 dark:text-gray-300">This exercise has no questions recorded.</p>
          ) : (
            <div className="relative mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Answers (scrolls sideways)">
            <table className="w-full text-left text-sm">
              <thead className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">
                <tr>
                  <th scope="col" className="py-1 pr-2">Question</th>
                  <th scope="col" className="py-1 pr-2">Student answered</th>
                  <th scope="col" className="py-1 pr-2">Expected</th>
                  <th scope="col" className="py-1"><span className="sr-only">Result</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft text-ink dark:divide-gray-700 dark:text-gray-200">
                {a.review.map((r, i) => {
                  const v = VERDICT[String(r.correct) as keyof typeof VERDICT];
                  return (
                    <tr key={i}>
                      <td className="py-1 pr-2">{r.question}</td>
                      <td className="py-1 pr-2 font-medium">
                        {r.given || <span className="italic text-ink-3 dark:text-gray-400">no answer</span>}
                        {r.tries && <span className="block text-xs font-normal text-ink-2 dark:text-gray-300">{r.tries}</span>}
                      </td>
                      <td className="py-1 pr-2">{r.expected || "—"}</td>
                      <td className={`py-1 font-bold ${v.cls}`}>
                        <span aria-hidden="true">{v.mark}</span>
                        <span className="sr-only">{v.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

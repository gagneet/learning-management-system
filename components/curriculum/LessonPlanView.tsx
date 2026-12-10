// @featuretrace:lesson-plans — One view of a lesson plan for staff (Skill Map step, planner and console side panel); prints cleanly.
// Layer: frontend
// Data flow: LessonPlan (resolved for the centre by the caller) → sections in teaching order, worked answers shown (staff only, centre-scoped)
// Related: lib/curriculum/lesson-plan.ts
//          components/curriculum/LessonPlanButton.tsx
//          app/dashboard/tutor/skill-map/page.tsx
// Tests: tests/api/lesson-plan-view.test.ts
import type { Activity, LessonPlan } from "@/lib/curriculum/lesson-plan";
import { TERMS } from "@/lib/curriculum/terms";

const H3 = "text-sm font-semibold text-ink dark:text-white";
const TEXT = "text-sm text-ink dark:text-gray-100";
const MUTED = "text-sm text-ink-2 dark:text-gray-300";

function Part({ title, minutes, children }: { title: string; minutes?: number; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5 border-t border-line pt-3 dark:border-gray-700">
      <h3 className={H3}>
        {title}
        {minutes !== undefined && <span className="ml-2 font-mono text-xs font-normal text-ink-3 dark:text-gray-400">{minutes} min</span>}
      </h3>
      {children}
    </section>
  );
}

function ActivityBody({ activity }: { activity: Activity }) {
  return (
    <>
      <p className={`${TEXT} font-medium`}>{activity.title}</p>
      <ol className={`${TEXT} list-decimal space-y-1 pl-5`}>
        {activity.steps.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      {activity.items && (
        <ol className={`${MUTED} mt-1 list-[lower-alpha] space-y-1 pl-5`}>
          {activity.items.map((q, i) => (
            <li key={i} className="break-inside-avoid">
              {q.prompt} <span className="text-ink-3 dark:text-gray-400">· Answer: {q.answer}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

/** The whole plan for staff, in teaching order. `passage` is the reading passage when the plan names one. */
export default function LessonPlanView({ plan, passage }: { plan: LessonPlan; passage?: string | null }) {
  const m = plan.minutes;
  const total = m.warmUp + m.teach + m.guided + m.independent + m.check;
  return (
    <div className="flex flex-col gap-3" data-testid="lesson-plan">
      <div className="flex flex-col gap-1">
        <p className="text-base font-semibold text-ink dark:text-white">{plan.objective}</p>
        <p className="font-mono text-xs text-ink-3 dark:text-gray-400">{total} min</p>
        <ul className={`${TEXT} list-disc space-y-0.5 pl-5`} aria-label="Success criteria">
          {plan.successCriteria.map((c, i) => <li key={i}>{c}</li>)}
        </ul>
      </div>

      {plan.vocabulary.length > 0 && (
        <Part title="New words">
          <dl className={`${TEXT} grid grid-cols-[auto_1fr] gap-x-3 gap-y-1`}>
            {plan.vocabulary.map((v) => (
              <div key={v.word} className="contents">
                <dt className="font-medium">{v.word}</dt>
                <dd className="text-ink-2 dark:text-gray-300">{v.meaning}</dd>
              </div>
            ))}
          </dl>
        </Part>
      )}

      {plan.resources.length > 0 && (
        <Part title="You will need">
          <ul className={`${TEXT} list-disc space-y-0.5 pl-5`}>
            {plan.resources.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        </Part>
      )}

      {passage && (
        <Part title="Reading passage">
          <p className="rounded-card border border-line p-3 font-read text-sm text-ink dark:border-gray-600 dark:text-gray-100">{passage}</p>
        </Part>
      )}

      <Part title="Warm-up" minutes={m.warmUp}>
        <ActivityBody activity={plan.warmUp} />
      </Part>

      <Part title="Teach (I do)" minutes={m.teach}>
        <p className={TEXT}>{plan.teach.explain}</p>
        <ol className="flex flex-col gap-2">
          {plan.teach.workedExamples.map((w, i) => (
            <li key={i} className="break-inside-avoid rounded-card border border-line p-3 dark:border-gray-600">
              <p className={`${TEXT} font-medium`}>{w.problem}</p>
              <ol className={`${MUTED} list-decimal space-y-0.5 pl-5`}>
                {w.steps.map((s, j) => <li key={j}>{s}</li>)}
              </ol>
              <p className={TEXT}><span className="font-medium">Answer:</span> {w.answer}</p>
            </li>
          ))}
        </ol>
      </Part>

      <Part title="Together (We do)" minutes={m.guided}>
        <ActivityBody activity={plan.guided} />
      </Part>

      <Part title="On their own (You do)" minutes={m.independent}>
        <ActivityBody activity={plan.independent} />
      </Part>

      <Part title={`Check: the ${TERMS.quickCheck}`} minutes={m.check}>
        <p className={MUTED}>The step&apos;s four-question {TERMS.quickCheck}, on screen or on the {TERMS.practiceSheet}.</p>
      </Part>

      {plan.fastFinisher && (
        <Part title="Fast finisher">
          <ActivityBody activity={plan.fastFinisher} />
        </Part>
      )}

      {plan.support && (
        <Part title="If a student is stuck">
          <p className={TEXT}>{plan.support}</p>
        </Part>
      )}
    </div>
  );
}

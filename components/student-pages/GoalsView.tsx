// @featuretrace:student-pages — My Goals (template B): goal cards with an achieved meter; ages 14+ add their own, younger see tutor-set goals.
// Layer: frontend
// Data flow: app/dashboard/student/goals/page.tsx (own goals, centre zone) → GoalsView (pure) + NewGoalForm (14+ only)
// Related: lib/student-pages.ts (goalRows, canCreateGoals), app/api/v1/student-goals/route.ts
// Tests: tests/api/student-pages-views.test.ts
import type { ReactNode } from "react";
import { CircleCheck, Target } from "lucide-react";
import { ListPage } from "@/components/templates";
import { Chip } from "@/components/ui/Chip";
import { DUE_TONE } from "@/components/student-home/MiddleHome";
import type { GoalRow } from "@/lib/student-pages";
import type { StudentContext } from "@/lib/student-context";

const CATEGORY: Record<string, string> = { ACADEMIC: "Learning", PERSONAL: "Personal", SKILL: "Skill" };

export default function GoalsView({
  audience, canCreate, goals, form, actions,
}: {
  audience: StudentContext["audience"];
  canCreate: boolean;
  goals: GoalRow[];
  /** The "new goal" form (ages 14+). */
  form?: ReactNode;
  /** R2-7: a goal's actions (done / undo, edit, remove), drawn by the page. */
  actions?: (g: GoalRow) => ReactNode;
}) {
  const achieved = goals.filter((g) => g.achieved).length;
  const young = audience === "young";
  return (
    <ListPage
      audience={audience}
      title="My Goals"
      description={canCreate ? "Set your own goals and tick them off." : "The goals you and your tutor chose together. Ask your tutor if you'd like a new one."}
    >
      {form}
      {goals.length > 0 && (
        <section aria-label="Goals achieved" className="flex flex-col gap-2 rounded-card-student border border-line bg-white px-6 py-5 dark:border-gray-700 dark:bg-gray-800">
          <p className="font-read text-lg text-ink dark:text-white">
            <strong className="text-2xl font-semibold">{achieved}</strong> of {goals.length} goals achieved
          </p>
          <div
            role="meter"
            aria-label="Goals achieved"
            aria-valuemin={0}
            aria-valuemax={goals.length}
            aria-valuenow={achieved}
            aria-valuetext={`${achieved} of ${goals.length}`}
            className="h-3 overflow-hidden rounded-full bg-[#EEF2F1] dark:bg-gray-700"
          >
            <div className="h-full rounded-full bg-role-student" style={{ width: `${Math.round((achieved / goals.length) * 100)}%` }} />
          </div>
        </section>
      )}
      {goals.length === 0 ? (
        <p className="rounded-card-student border border-line bg-white px-6 py-8 font-read text-[17px] text-ink-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
          {canCreate ? "No goals yet. Set your first one above." : "No goals yet. Your tutor will set some with you."}
        </p>
      ) : (
        <ul className={`grid gap-4 ${young ? "" : "md:grid-cols-2"}`}>
          {goals.map((g) => (
            <li
              key={g.id}
              className={`flex flex-col gap-3 border px-6 py-5 ${young ? "rounded-card-young" : "rounded-card-student"} ${
                g.achieved ? "border-[#CFE6D8] bg-[#F4FAF6] dark:border-green-800 dark:bg-green-950/30" : "border-line bg-white dark:border-gray-700 dark:bg-gray-800"
              }`}
            >
              <div className="flex items-center gap-2">
                {g.achieved ? (
                  <CircleCheck className="h-5 w-5 text-[#2E7D4F] dark:text-green-300" aria-hidden="true" />
                ) : (
                  <Target className="h-5 w-5 text-[#0E6E78] dark:text-teal-300" aria-hidden="true" />
                )}
                {g.category && <Chip>{CATEGORY[g.category] ?? g.category}</Chip>}
                <span className="sr-only">{g.achieved ? "Achieved goal:" : "Goal:"}</span>
              </div>
              <p className={`font-read text-ink dark:text-white ${young ? "text-xl" : "text-lg"}`}>{g.text}</p>
              {g.dueText && <p className={`text-[13px] font-semibold ${DUE_TONE[g.tone]}`}>{g.dueText}</p>}
              {actions?.(g)}
            </li>
          ))}
        </ul>
      )}
    </ListPage>
  );
}

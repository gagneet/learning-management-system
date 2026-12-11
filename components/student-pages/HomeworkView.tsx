// @featuretrace:student-pages — Homework (template B): To do / Marked tabs in the URL; rows like the Middle home (progress bar, due chip).
// Layer: frontend
// Data flow: app/dashboard/student/homework/page.tsx (own homework, centre-scoped) → HomeworkView (pure, no hooks)
// Related: lib/student-home.ts (homeworkRows), lib/student-pages.ts (homeworkTab), components/student-home/MiddleHome.tsx
// Tests: tests/api/student-pages-views.test.ts
import Link from "next/link";
import { ListPage } from "@/components/templates";
import { Segmented } from "@/components/ui/Segmented";
import { DUE_TONE } from "@/components/student-home/MiddleHome";
import type { HomeworkRow } from "@/lib/student-home";
import type { HomeworkTab } from "@/lib/student-pages";
import type { StudentContext } from "@/lib/student-context";

export interface HomeworkViewRow extends HomeworkRow {
  /** Marked work: the tutor's comment. */
  feedback: string | null;
  /** "Continue" / "Start" / "See feedback". */
  actionLabel: string;
}

const BASE = "/dashboard/student/homework";

export default function HomeworkView({
  audience, tab, counts, rows,
}: {
  audience: StudentContext["audience"];
  tab: HomeworkTab;
  counts: Record<HomeworkTab, number>;
  rows: HomeworkViewRow[];
}) {
  return (
    <ListPage
      audience={audience}
      title="Homework"
      description="What to do next, and the work your tutor has marked."
      toolbar={
        <Segmented
          label="Homework"
          value={tab}
          options={[
            { value: "todo", label: `To do (${counts.todo})`, href: BASE },
            { value: "marked", label: `Marked (${counts.marked})`, href: `${BASE}?status=GRADED` },
          ]}
        />
      }
    >
      {rows.length === 0 ? (
        <p className="rounded-card-student border border-line bg-white px-6 py-8 font-read text-[17px] text-ink-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
          {tab === "todo" ? "No homework to do right now." : "Nothing marked yet. Marked work shows up here with your tutor's comments."}
        </p>
      ) : (
        <ul className="rounded-card-student border border-line bg-white px-6 dark:border-gray-700 dark:bg-gray-800">
          {rows.map((h) => (
            <li
              key={h.id}
              className="relative grid grid-cols-1 gap-2 border-t border-[#EEF2F1] py-4 first:border-t-0 has-[.card-link:focus-visible]:ring-[3px] has-[.card-link:focus-visible]:ring-[var(--role-ink)] dark:has-[.card-link:focus-visible]:ring-[var(--role-pill)] sm:grid-cols-[minmax(0,1fr)_160px_130px] sm:items-center sm:gap-4 dark:border-gray-700"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <h2 className="min-w-0">
                  <Link
                    href={h.href}
                    className="card-link font-read text-[17px] font-medium text-ink focus:outline-none after:absolute after:inset-0 after:content-[''] dark:text-white"
                  >
                    {h.title}
                    <span className="sr-only"> ({h.actionLabel})</span>
                  </Link>
                </h2>
                <span className="text-[13px] text-ink-2 dark:text-gray-300">{h.subtitle}</span>
                {h.feedback && (
                  <p className="mt-1.5 rounded-xl bg-[#F0F9F8] px-3.5 py-2.5 font-read text-[15px] text-[#0E4F56] dark:bg-teal-900/30 dark:text-teal-100">
                    <span className="font-semibold">Your tutor says:</span> {h.feedback}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <span className="block h-2 overflow-hidden rounded bg-[#EEF2F1] dark:bg-gray-700" aria-hidden="true">
                  <span className="block h-full bg-role-student" style={{ width: `${h.pct}%` }} />
                </span>
                <span className="text-xs text-ink-2 dark:text-gray-300">{h.progressText}</span>
              </div>
              <span className={`text-[13px] font-semibold sm:text-right ${DUE_TONE[h.tone]}`}>{h.dueText}</span>
            </li>
          ))}
        </ul>
      )}
    </ListPage>
  );
}

// @featuretrace:student-pages — Catch-ups (template B): "repair your week" for ages 9+ (the weekly run on top), rows by due date.
// Layer: frontend
// Data flow: app/dashboard/student/catchups/page.tsx (own packages + attendance, centre zone) → CatchUpsView (pure, no hooks)
// Related: lib/student-pages.ts (catchUpRows), lib/student-home.ts (weeklyRun), components/student-home/MiddleHome.tsx (same weekly run)
// Tests: tests/api/student-pages-views.test.ts
import Link from "next/link";
import { CalendarCheck, PartyPopper } from "lucide-react";
import { ListPage } from "@/components/templates";
import { Chip } from "@/components/ui/Chip";
import type { CatchUpRow, CatchUpState } from "@/lib/student-pages";
import type { RunWeek } from "@/lib/student-home";
import type { StudentContext } from "@/lib/student-context";

const CHIP: Record<CatchUpState, { bg: string; ink: string }> = {
  late: { bg: "#FDF1E6", ink: "#8A3F0C" },
  todo: { bg: "#EAF0FA", ink: "#1E4A94" },
  started: { bg: "#FCF5DD", ink: "#6B4E05" },
  done: { bg: "#E9F5EE", ink: "#1F5C39" },
};

const CARD = "rounded-card-student border border-line bg-white dark:border-gray-700 dark:bg-gray-800";

function WeeklyRun({ weeks, count }: { weeks: RunWeek[]; count: number }) {
  return (
    <section aria-labelledby="run-title" className={`${CARD} flex flex-col gap-3.5 px-6 py-5`}>
      <div className="flex items-center gap-2.5">
        <CalendarCheck className="h-5 w-5 text-ink-2 dark:text-gray-300" aria-hidden="true" />
        <h2 id="run-title" className="flex-1 text-lg font-semibold text-ink dark:text-white">Repair your week</h2>
        <span className="text-[13px] text-ink-2 dark:text-gray-300">
          Weekly run: {count} {count === 1 ? "week" : "weeks"}
        </span>
      </div>
      <ol className="flex gap-2">
        {weeks.map((w, i) => (
          <li
            key={i}
            className={`flex h-9 flex-1 items-center justify-center rounded-[10px] text-xs font-semibold ${
              w.state === "on"
                ? "bg-[#E1F2F1] text-[#0E6E78] dark:bg-teal-900/60 dark:text-teal-100"
                : w.state === "fixed"
                  ? "bg-[#FFF1E0] text-[#9A4A0C] dark:bg-orange-950/60 dark:text-orange-200"
                  : "bg-[#F6F8F7] text-ink-3 dark:bg-gray-700 dark:text-gray-300"
            }`}
          >
            <span aria-hidden="true">{w.label}</span>
            <span className="sr-only">
              Week {i + 1}: {w.state === "on" ? "came to a lesson" : w.state === "fixed" ? "repaired with a catch-up" : "no lesson"}
            </span>
          </li>
        ))}
      </ol>
      <p className="font-read text-[15px] text-ink-2 dark:text-gray-300">Missed a lesson? Finish its catch-up and that week counts again.</p>
    </section>
  );
}

export default function CatchUpsView({
  audience, rows, run,
}: {
  audience: StudentContext["audience"];
  rows: CatchUpRow[];
  /** Ages 9+ only; null when there is no attendance in the last six weeks. */
  run: { weeks: RunWeek[]; count: number } | null;
}) {
  const young = audience === "young";
  return (
    <ListPage
      audience={audience}
      title={young ? "Catch-up lessons" : "Catch-ups"}
      description={young ? "Lessons you missed. You can do them now." : "Work from lessons you missed, so you stay on track."}
    >
      {run && <WeeklyRun weeks={run.weeks} count={run.count} />}
      {rows.length === 0 ? (
        <div className={`${CARD} flex items-center gap-3 px-6 py-8`}>
          <PartyPopper className="h-6 w-6 shrink-0 text-[#0E6E78] dark:text-teal-300" aria-hidden="true" />
          <p className="font-read text-[17px] text-ink dark:text-white">All caught up! You don&apos;t have any catch-up work.</p>
        </div>
      ) : (
        <ul className={`grid gap-3 ${young ? "" : "md:grid-cols-2"}`}>
          {rows.map((r) => (
            <li
              key={r.id}
              className={`relative flex flex-col gap-2 border px-5 py-4 has-[.card-link:focus-visible]:ring-[3px] has-[.card-link:focus-visible]:ring-[var(--role-ink)] dark:has-[.card-link:focus-visible]:ring-[var(--role-pill)] ${
                young ? "rounded-card-young" : "rounded-card-student"
              } ${r.state === "done" ? "border-line-soft bg-paper dark:border-gray-700 dark:bg-gray-800/60" : "border-line bg-white dark:border-gray-700 dark:bg-gray-800"}`}
            >
              <div className="flex items-start gap-3">
                <h2 className="min-w-0 flex-1">
                  <Link
                    href={`/dashboard/student/catchups/${r.id}`}
                    className={`card-link font-read font-medium text-ink focus:outline-none after:absolute after:inset-0 after:content-[''] dark:text-white ${young ? "text-xl" : "text-[17px]"}`}
                  >
                    {r.title}
                  </Link>
                </h2>
                <Chip bg={CHIP[r.state].bg} ink={CHIP[r.state].ink}>{r.stateLabel}</Chip>
              </div>
              <p className="text-[13px] text-ink-2 dark:text-gray-300">
                {r.missedText} · {r.dueText}
              </p>
            </li>
          ))}
        </ul>
      )}
    </ListPage>
  );
}

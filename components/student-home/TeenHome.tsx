// @featuretrace:student-home — Ages 14+ home: three summary cards, Subjects table, level line vs expected, homework, goals, private feedback.
// Layer: frontend
// Data flow: StudentHomeView (lib/student-home-data.ts) → cards/table/LineChart (the dark sidebar is the shell's)
// Related: design_handoff_aetherlearn/designs/Student Home - Teen (14+).dc.html
//          lib/student-home.ts (levelChart, vsYear, dueThisWeek)
//          components/charts/LineChart.tsx
// Tests: tests/api/student-home-views.test.ts
import Link from "next/link";
import type { ReactNode } from "react";
import { Check, Lock, MapPin, Video } from "lucide-react";
import { LevelProgress } from "@/components/ui/LevelProgress";
import { LineChart } from "@/components/charts/LineChart";
import type { VsTone } from "@/lib/student-home";
import type { StudentHomeView } from "@/lib/student-home-data";
import { DUE_TONE, HEADER_LINK } from "./MiddleHome";
import { TERMS } from "@/lib/curriculum/terms";

const CARD = "rounded-[14px] border border-[#E3E3DF] bg-white dark:border-gray-700 dark:bg-gray-800";
const EYEBROW = "text-xs uppercase tracking-[0.06em] text-ink-2 dark:text-gray-300";
const VS: Record<VsTone, string> = {
  ahead: "text-[#1E5A33] dark:text-green-300",
  at: "text-ink-2 dark:text-gray-300",
  behind: "text-[#9A4A0C] dark:text-orange-300",
};

function Panel({ title, aside, children, className = "" }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`${CARD} flex flex-col gap-2.5 px-[22px] py-5 ${className}`}>
      <div className="flex items-center gap-2">
        <h2 className="flex-1 text-base font-semibold text-ink dark:text-white">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

const fmtYear = (v: number) => `Y${Math.round(v * 10) / 10}`;

export default function TeenHome({ view }: { view: StudentHomeView }) {
  const { todayLabel, fullName, centreName, nextSession, dueThisWeek, upcomingAssessment, levels, levelChart, homework, goals, tutorNote } = view;
  const open = homework.filter((h) => h.open).slice(0, 4);

  return (
    <main id="main-content" className="flex flex-col gap-[22px] px-4 pb-10 pt-7 sm:px-8">
      <header>
        <h1 className="text-[26px] font-semibold tracking-[-0.01em] text-ink dark:text-white">{todayLabel}</h1>
        <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">{[fullName, centreName].filter(Boolean).join(" · ")}</p>
      </header>

      <section aria-label="This week" className="grid gap-4 md:grid-cols-3">
        <div className={`${CARD} flex flex-col gap-2 px-5 py-[18px]`}>
          <h2 className={EYEBROW}>Next session</h2>
          {nextSession ? (
            <>
              <strong className="text-lg font-semibold text-ink dark:text-white">{nextSession.title}</strong>
              <span className="flex items-center gap-1.5 text-[13px] text-ink-2 dark:text-gray-300">
                {nextSession.mode === "PHYSICAL" ? <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> : <Video className="h-3.5 w-3.5" aria-hidden="true" />}
                {nextSession.mode === "PHYSICAL" ? "At the centre" : nextSession.mode === "HYBRID" ? "At the centre or online" : "Online"} · {nextSession.whenText} · {nextSession.tutorName}
              </span>
              <a
                href={nextSession.joinHref}
                {...(nextSession.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="mt-1 inline-flex h-9 items-center self-start rounded-[9px] bg-role-student px-3.5 text-[13px] font-medium text-white hover:bg-[#0B6A73] [@media(pointer:coarse)]:h-11"
              >
                {nextSession.live ? "Join now" : nextSession.external ? "Join" : "Open session"}
                <span className="sr-only">: {nextSession.title}</span>
              </a>
            </>
          ) : (
            <span className="text-[13px] text-ink-2 dark:text-gray-300">No sessions booked.</span>
          )}
        </div>
        <div className={`${CARD} flex flex-col gap-2 px-5 py-[18px]`}>
          <h2 className={EYEBROW}>Due this week</h2>
          <strong className="text-lg font-semibold text-ink dark:text-white">
            {dueThisWeek.count} {dueThisWeek.count === 1 ? "item" : "items"}
          </strong>
          {dueThisWeek.soonest && <span className={`text-[13px] ${DUE_TONE.soon}`}>{dueThisWeek.soonest}</span>}
        </div>
        <div className={`${CARD} flex flex-col gap-2 px-5 py-[18px]`}>
          <h2 className={EYEBROW}>Upcoming assessment</h2>
          {upcomingAssessment ? (
            <>
              <strong className="text-lg font-semibold text-ink dark:text-white">{upcomingAssessment.title}</strong>
              <span className="text-[13px] text-ink-2 dark:text-gray-300">{upcomingAssessment.detail}</span>
            </>
          ) : (
            <span className="text-[13px] text-ink-2 dark:text-gray-300">Nothing booked.</span>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <Panel
            title="Subjects"
            aside={
              <Link href="/dashboard/student/assessment" className={`${HEADER_LINK} !text-[13px]`}>
                Levels<span className="sr-only"> in detail</span>
              </Link>
            }
          >
            {levels.length === 0 ? (
              <p className="text-sm text-ink-2 dark:text-gray-300">Your tutor sets your levels after your first assessment.</p>
            ) : (
              <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
                <table className="w-full min-w-[520px] text-sm">
                  <caption className="sr-only">Assessed level in each subject, against the level expected for your age</caption>
                  <thead>
                    <tr className="border-b border-[#EFEFEC] text-left text-[11px] uppercase tracking-[0.05em] text-ink-3 dark:border-gray-700 dark:text-gray-400">
                      <th scope="col" className="w-[150px] pb-2 font-normal">Subject</th>
                      <th scope="col" className="pb-2 font-normal">Level progress</th>
                      <th scope="col" className="w-[90px] pb-2 font-normal">Level</th>
                      <th scope="col" className="w-[110px] pb-2 text-right font-normal">vs year</th>
                    </tr>
                  </thead>
                  <tbody>
                    {levels.map((l) => (
                      <tr key={l.placementId} className="border-b border-[#F4F4F1] dark:border-gray-700">
                        <th scope="row" className="py-3 pr-3.5 text-left font-medium text-ink dark:text-white">{l.subjectName}</th>
                        <td className="py-3 pr-3.5">
                          <div className="flex flex-col gap-1">
                            <LevelProgress done={l.done} total={l.total} label={`${l.subjectName}: lessons mastered`} />
                            <span className="text-xs text-ink-2 dark:text-gray-300">
                              {l.promotionNext ? `${TERMS.levelTest} next` : `${l.done} of ${l.total} lessons`}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 pr-3.5 font-mono text-[13px] text-ink dark:text-gray-100">{l.yearLabel}</td>
                        <td className={`py-3 text-right text-[13px] font-medium ${l.vs ? VS[l.vs.tone] : "text-ink-2 dark:text-gray-300"}`}>{l.vs?.text ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {levelChart && (
            <LineChart
              title={`${levelChart.subjectName} assessed level, this year`}
              note="In Year levels"
              xLabels={levelChart.xLabels}
              format={fmtYear}
              series={[
                { label: "My level", color: "#0E7C86", values: levelChart.level },
                ...(levelChart.expected.some((v) => v !== null) ? [{ label: "Expected for my age", color: "#8A9099", values: levelChart.expected, dashed: true }] : []),
              ]}
            />
          )}
        </div>

        <div className="flex flex-col gap-5">
          <Panel
            title="Homework"
            aside={
              <Link href="/dashboard/student/homework" className={`${HEADER_LINK} !text-[13px]`}>
                All<span className="sr-only"> homework</span>
              </Link>
            }
          >
            {open.length === 0 ? (
              <p className="text-sm text-ink-2 dark:text-gray-300">Nothing to hand in.</p>
            ) : (
              <ul>
                {open.map((h) => (
                  <li key={h.id} className="flex items-center gap-3 border-t border-[#F4F4F1] py-2.5 dark:border-gray-700">
                    <span className="h-[18px] w-[18px] flex-none rounded-[5px] border-2 border-[#C9CED6] dark:border-gray-500" aria-hidden="true" />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <Link href={h.href} className="text-sm text-ink hover:underline dark:text-white [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center">
                        {h.title}
                      </Link>
                      <span className="text-xs text-ink-2 dark:text-gray-300">{h.progressText}</span>
                    </div>
                    <span className={`font-mono text-xs ${DUE_TONE[h.tone]}`}>{h.dueText}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="My goals"
            aside={
              <Link href="/dashboard/student/goals" className={`${HEADER_LINK} !text-[13px]`}>
                Edit<span className="sr-only"> goals</span>
              </Link>
            }
            className="!gap-3"
          >
            {goals.length === 0 ? (
              <p className="text-sm text-ink-2 dark:text-gray-300">Set a goal with your tutor.</p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {goals.map((g) => (
                  <li key={g.id} className="flex items-start gap-2 text-sm text-ink dark:text-gray-100">
                    {g.achieved ? (
                      <Check className="mt-0.5 h-4 w-4 flex-none text-[#1E5A33] dark:text-green-300" aria-hidden="true" />
                    ) : (
                      <span className="mt-1.5 h-2 w-2 flex-none rounded-full bg-role-student" aria-hidden="true" />
                    )}
                    <span className="flex-1">
                      {g.achieved && <span className="sr-only">Reached: </span>}
                      {g.text}
                    </span>
                    {g.targetText && !g.achieved && <span className="whitespace-nowrap text-xs text-ink-2 dark:text-gray-300">{g.targetText}</span>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {tutorNote && (
            <section className="flex flex-col gap-2 rounded-[14px] border border-[#D6E8E6] bg-[#F1F7F6] px-5 py-[18px] dark:border-teal-800 dark:bg-teal-950/40">
              <h2 className="flex items-center gap-1.5 text-xs uppercase tracking-[0.06em] text-[#0E6E78] dark:text-teal-200">
                <Lock className="h-[13px] w-[13px]" aria-hidden="true" />
                Private feedback
              </h2>
              <p className="font-read text-sm leading-normal text-ink dark:text-gray-100">“{tutorNote.text}”</p>
              <span className="text-xs text-ink-2 dark:text-gray-300">
                {tutorNote.tutorName} · {tutorNote.when} · shared with you and your parents
              </span>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

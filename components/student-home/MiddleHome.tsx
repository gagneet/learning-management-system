// @featuretrace:student-home — Ages 9–13 home: today's plan + Continue, homework, the teal level card, tutor note, weekly run.
// Layer: frontend
// Data flow: StudentHomeView (lib/student-home-data.ts) → sections; no XP, no level number from points, no ranking
// Related: design_handoff_aetherlearn/designs/Student Home - Middle (9-13).dc.html
//          lib/student-home.ts
// Tests: tests/api/student-home-views.test.ts
import Link from "next/link";
import type { ReactNode } from "react";
import { Users, BookOpen, CalendarCheck, Check, Circle, Laptop, Map as MapIcon, PencilLine, Play, Star, User, type LucideIcon } from "lucide-react";
import { LevelProgress } from "@/components/ui/LevelProgress";
import type { PlanItemKind } from "@prisma/client";
import type { HomeworkTone } from "@/lib/student-home";
import type { StudentHomeView } from "@/lib/student-home-data";
import type { NewsItem } from "@/lib/student-news";
import NewsCard from "./NewsCard";
import { TERMS } from "@/lib/curriculum/terms";

const CARD = "flex flex-col rounded-card-student border border-[#E2E8E6] bg-white dark:border-gray-700 dark:bg-gray-800";
const H2 = "text-xl font-semibold text-ink dark:text-white";
/** Small text links in card headers: 44 px tall on touch screens. */
export const HEADER_LINK =
  "inline-flex items-center text-sm font-medium text-[#0E6E78] underline-offset-2 hover:underline dark:text-teal-300 [@media(pointer:coarse)]:min-h-11";

export const KIND: Record<PlanItemKind, { label: (tutor: string) => string; Icon: LucideIcon }> = {
  COMPUTER: { label: () => "Computer", Icon: Laptop },
  TUTOR_LED: { label: (t) => `With ${t}`, Icon: User },
  WRITTEN: { label: () => "On paper", Icon: PencilLine },
};

export const DUE_TONE: Record<HomeworkTone, string> = {
  soon: "text-[#9A4A0C] dark:text-orange-300",
  normal: "text-ink-2 dark:text-gray-300",
  done: "text-[#1E5A33] dark:text-green-300",
};

function Section({ title, icon, aside, children, className = "" }: { title: string; icon?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`${CARD} gap-3.5 px-6 py-[22px] ${className}`}>
      <div className="flex items-center gap-2.5">
        {icon}
        <h2 className={`flex-1 ${H2} ${icon ? "text-lg" : ""}`}>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export default function MiddleHome({ view, news = [] }: { view: StudentHomeView; news?: NewsItem[] }) {
  const { firstName, today, homework, levels, tutorNote, weeklyRun, groupGoal } = view;
  const [main, ...others] = levels;
  const hw = homework.slice(0, 3);

  return (
    <main id="main-content" className="px-4 pb-12 pt-8 sm:px-10">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[34px] dark:text-white">Hey {firstName}, ready for today?</h1>
            <p className="font-read text-lg text-ink-2 dark:text-gray-300">
              {today ? `${today.title} with ${today.tutorName} · ${today.timeText} · ${today.placeText}` : "No lesson today."}
            </p>
          </div>

          <Section
            title="Today's plan"
            className="!gap-[18px] !px-[26px] !py-6"
            aside={today && today.steps.length > 0 && <span className="text-sm text-ink-2 dark:text-gray-300">{today.doneCount} of {today.steps.length} done</span>}
          >
            {today && today.steps.length > 0 ? (
              <>
                <ol className="flex flex-col gap-2.5">
                  {today.steps.map((s) => {
                    const k = KIND[s.kind];
                    const now = s.state === "now";
                    const done = s.state === "done";
                    return (
                      <li
                        key={s.id}
                        aria-current={now ? "step" : undefined}
                        className={`grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border-2 px-4 py-3.5 ${
                          now ? "border-role-student bg-[#F0F9F8] dark:border-teal-400 dark:bg-teal-950/40" : "border-[#EEF2F1] bg-white dark:border-gray-700 dark:bg-gray-800"
                        }`}
                      >
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-full ${
                            done ? "bg-[#2E7D4F] text-white" : now ? "bg-role-student text-white" : "bg-[#EEF2F1] text-ink-3 dark:bg-gray-700 dark:text-gray-300"
                          }`}
                          aria-hidden="true"
                        >
                          {done ? <Check className="h-5 w-5" /> : now ? <Play className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                        </span>
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <strong className="font-read text-[17px] font-medium text-ink dark:text-white">{s.title}</strong>
                          <span className="flex items-center gap-1.5 text-[13px] text-ink-2 dark:text-gray-300">
                            <k.Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            {k.label(today.tutorName)} · {s.minutes} min
                          </span>
                        </div>
                        <span className={`text-sm font-semibold ${done ? "text-[#1E5A33] dark:text-green-300" : "text-[#0E6E78] dark:text-teal-300"}`}>
                          {done ? "Done" : now ? "Now" : <span className="sr-only">To do</span>}
                        </span>
                      </li>
                    );
                  })}
                </ol>
                {today.continueHref && (
                  <Link
                    href={today.continueHref}
                    data-primary="true"
                    className="flex h-[60px] items-center justify-center gap-2.5 rounded-2xl bg-role-student px-4 text-lg font-semibold text-white transition-colors duration-150 hover:bg-[#0B6A73]"
                  >
                    <Play className="h-5 w-5" aria-hidden="true" />
                    <span className="min-w-0 truncate">Continue: {today.continueTitle}</span>
                  </Link>
                )}
              </>
            ) : (
              <p className="font-read text-[17px] text-ink-2 dark:text-gray-300">
                {today ? "Your tutor hasn't set a plan for this lesson yet." : "There's no lesson today."}{" "}
                <Link href="/dashboard/student/sessions" className="font-medium text-[#0E6E78] underline dark:text-teal-300">
                  See my sessions
                </Link>
              </p>
            )}
          </Section>

          <Section
            title="Homework"
            className="!px-[26px] !py-6"
            aside={
              <Link href="/dashboard/student/homework" className={HEADER_LINK}>
                See all<span className="sr-only"> homework</span>
              </Link>
            }
          >
            {hw.length === 0 ? (
              <p className="font-read text-[17px] text-ink-2 dark:text-gray-300">No homework right now.</p>
            ) : (
              <ul>
                {hw.map((h) => (
                  <li key={h.id} className="grid grid-cols-1 gap-2 border-t border-[#EEF2F1] py-3 sm:grid-cols-[minmax(0,1fr)_140px_120px] sm:items-center sm:gap-4 dark:border-gray-700">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <Link href={h.href} className="font-medium text-ink hover:underline dark:text-white [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center">
                        {h.title}
                      </Link>
                      <span className="text-[13px] text-ink-2 dark:text-gray-300">{h.subtitle}</span>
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
          </Section>
        </div>

        <div className="flex flex-col gap-6">
          <NewsCard items={news} tier="tier2" />
          {main && (
            <section className="flex flex-col gap-4 rounded-card-student bg-role-student px-[26px] py-6 text-white dark:bg-teal-900">
              <div className="flex items-center gap-2.5">
                <MapIcon className="h-5 w-5" aria-hidden="true" />
                <h2 className="flex-1 text-lg font-semibold">
                  {main.subjectName} · {main.yearLabel}
                </h2>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="text-5xl font-semibold leading-none">{main.done}</span>
                <span className="text-lg">of {main.total} lessons mastered</span>
              </div>
              <LevelProgress done={main.done} total={main.total} label={`${main.subjectName}: lessons mastered`} onDark />
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span>{main.promotionNext ? `Next: ${TERMS.levelTest}` : `Next: lesson ${main.done + 1}`}</span>
                {!main.promotionNext && <span>Then the {TERMS.levelTest}</span>}
              </div>
              {others.length > 0 && (
                <>
                  <div className="h-px bg-white/25" />
                  <ul className="flex flex-col gap-2">
                    {others.map((o) => (
                      <li key={o.placementId} className="flex items-center gap-2.5 text-sm">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                        {o.subjectName} · {o.yearLabel}
                        <span className="ml-auto">
                          {o.done} of {o.total}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <Link href="/dashboard/student/assessment" className="self-start text-sm font-semibold text-white underline underline-offset-2 [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center">
                See my levels
              </Link>
            </section>
          )}

          {tutorNote && (
            <Section
              title="From your tutor"
              icon={<Star className="h-5 w-5 text-[#B07F00]" aria-hidden="true" />}
              aside={<span className="text-[13px] capitalize text-ink-2 dark:text-gray-300">{tutorNote.when}</span>}
              className="!gap-3"
            >
              <p className="font-read text-[17px] leading-normal text-ink dark:text-gray-100">“{tutorNote.text}”</p>
              <span className="text-[13px] text-ink-2 dark:text-gray-300">{tutorNote.tutorName}</span>
            </Section>
          )}

          {groupGoal && (
            <Section title="Our group goal" icon={<Users className="h-5 w-5 text-ink-2 dark:text-gray-300" aria-hidden="true" />} className="!gap-3.5">
              <p className="font-read text-[15px] text-ink-2 dark:text-gray-300">{groupGoal.title}</p>
              <div
                role="meter"
                aria-label="Our group goal"
                aria-valuemin={0}
                aria-valuemax={groupGoal.target}
                aria-valuenow={Math.min(groupGoal.done, groupGoal.target)}
                aria-valuetext={`${groupGoal.done} of ${groupGoal.target}`}
                className="h-3.5 overflow-hidden rounded-full bg-[#EEF2F1] dark:bg-gray-700"
              >
                <div className="h-full rounded-full bg-owl" style={{ width: `${groupGoal.pct}%` }} />
              </div>
              <div className="flex justify-between text-[13px] text-ink-2 dark:text-gray-300">
                <span>
                  <strong className="text-ink dark:text-white">{groupGoal.done}</strong> of {groupGoal.target}
                  {groupGoal.mine > 0 ? ` · you added ${groupGoal.mine}` : ""}
                  {groupGoal.reached ? " · reached together!" : ""}
                </span>
                <span>{groupGoal.daysLeft === 0 ? "Last day" : `${groupGoal.daysLeft} ${groupGoal.daysLeft === 1 ? "day" : "days"} left`}</span>
              </div>
            </Section>
          )}

          {weeklyRun && (
            <Section
              title="Weekly run"
              icon={<CalendarCheck className="h-5 w-5 text-ink-2 dark:text-gray-300" aria-hidden="true" />}
              aside={<span className="text-[13px] text-ink-2 dark:text-gray-300">{weeklyRun.count} {weeklyRun.count === 1 ? "week" : "weeks"}</span>}
            >
              <ol className="flex gap-2">
                {weeklyRun.weeks.map((w, i) => (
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
              <span className="text-[13px] text-ink-2 dark:text-gray-300">A missed week can be repaired with a catch-up lesson.</span>
            </Section>
          )}
        </div>
      </div>
    </main>
  );
}

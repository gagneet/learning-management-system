"use client";
// @featuretrace:exercise-item-check — Level lesson in the lesson-player frame (design: Student Lesson Player).
// @featuretrace:lesson-plans — LP-3: "Learn the lesson" card when the lesson has a plan.
// Layer: frontend
// Data flow: page → LessonDetailClient → POST /api/v1/student-placements/[id]/lesson-completions (status flow); practice → /dashboard/student/exercises/[id] (centre-scoped)
// Related: components/exercises/player/PlayerHeader.tsx
//          components/exercises/player/parts.tsx
// Tests: tests/api/lesson-player.test.ts
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, Clock, Send } from "lucide-react";
import { lessonPath, progressSegments, subjectName } from "@/lib/exercise-player";
import { formatInZone } from "@/lib/academic/timezone";
import { PlayerHeader } from "@/components/exercises/player/PlayerHeader";
import { GoalsCard, PanelCard, type Goal } from "@/components/exercises/player/parts";
import { ToolsCard } from "@/components/exercises/player/ToolsCard";
import { BreakPrompt } from "@/components/exercises/player/BreakPrompt";
import { TERMS } from "@/lib/curriculum/terms";

interface Props {
  placementId: string;
  placement: {
    id: string;
    subject: string;
    lessonsCompleted: number;
    /** Lessons the level has (R2-1). */
    lessonsRequired: number;
    readyForPromotion: boolean;
    currentAge: {
      displayLabel: string;
      australianYear: string | null;
    };
  };
  lesson: {
    id: string;
    lessonNumber: number;
    title: string;
    description: string | null;
    learningObjectives: Array<{ objective: string; bloomsLevel?: string }> | null;
    difficultyScore: number;
    estimatedMinutes: number;
    curriculumCode: string | null;
    strandArea: string | null;
    subject: string;
  };
  completion: {
    id: string;
    status: string;
    score: number | null;
    percentageScore: number | null;
    feedback: string | null;
    timeSpentMinutes: number | null;
    startedAt: string | null;
    completedAt: string | null;
    gradedBy: { name: string | null; role: string } | null;
  } | null;
  prevLesson: { id: string; lessonNumber: number; title: string } | null;
  nextLesson: { id: string; lessonNumber: number; title: string } | null;
  totalLessons: number;
  /** The lesson's practice exercises (no questions, only how many) and whether each has been handed in. */
  exercises?: { id: string; title: string; questionCount: number; done: boolean }[];
  /** The placement's centre zone (centreTimezone()). */
  timeZone: string;
  /** Ages 5–8 (R2-9): "English · lesson 6", no difficulty, minutes, codes or the adult description. */
  young?: boolean;
  /** LP-3: the online lesson, when the lesson has a plan. */
  learnHref?: string;
}

/** Status always shows as a word; colour only supports it. */
const STATUS: Record<string, { label: string; className: string }> = {
  NOT_STARTED: { label: "Not started", className: "bg-[#F3F1EC] text-ink-2 dark:bg-gray-700 dark:text-gray-200" },
  IN_PROGRESS: { label: "In progress", className: "bg-[#E1F2F1] text-[#0E6E78] dark:bg-teal-900/40 dark:text-teal-200" },
  SUBMITTED: { label: "Waiting for marking", className: "bg-[#FCF5DD] text-[#8A6408] dark:bg-yellow-900/40 dark:text-yellow-200" },
  MARKED: { label: "Marked", className: "bg-[#E9F5EE] text-[#1F5C39] dark:bg-green-900/40 dark:text-green-200" },
  COMPLETED: { label: "Completed", className: "bg-[#E9F5EE] text-[#1F5C39] dark:bg-green-900/40 dark:text-green-200" },
  NEEDS_REVISION: { label: "Needs another try", className: "bg-[#FDF1E6] text-[#9A4A12] dark:bg-orange-900/40 dark:text-orange-200" },
};

const primary =
  "inline-flex h-[60px] items-center gap-2.5 rounded-2xl bg-[#0E7C86] px-9 text-[19px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#0B6A73] disabled:cursor-not-allowed disabled:bg-[#E2E8E6] disabled:text-ink-3 dark:disabled:bg-gray-700 dark:disabled:text-gray-300";
const secondary =
  "inline-flex h-11 items-center gap-2 rounded-xl border border-[#E2E8E6] bg-white px-4 text-[15px] text-ink hover:border-[#D9D4CA] dark:border-gray-600 dark:bg-gray-800 dark:text-white";
const info = "flex items-center justify-between gap-3 text-sm";
const infoLabel = "text-ink-2 dark:text-gray-300";
const infoValue = "font-medium text-ink dark:text-white";


export function LessonDetailClient({
  placementId,
  placement,
  lesson,
  completion,
  prevLesson,
  nextLesson,
  totalLessons,
  exercises = [],
  timeZone,
  young = false,
  learnHref,
}: Props) {
  const shortDate = (iso: string | null) => formatInZone(iso, timeZone, "date");
  const [currentStatus, setCurrentStatus] = useState(completion?.status ?? "NOT_STARTED");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [timeSpent, setTimeSpent] = useState<string>(String(lesson.estimatedMinutes));

  const lessonBasePath = `/dashboard/student/assessment/${placementId}/lesson`;
  const lessonHref = `${lessonBasePath}/${lesson.id}`;

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const updateStatus = async (newStatus: string, timeSpentMinutes?: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/student-placements/${placementId}/lesson-completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: lesson.id, status: newStatus, timeSpentMinutes }),
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentStatus(data.data.status);
        setShowSubmitForm(false);
        showToast(
          newStatus === "IN_PROGRESS"
            ? "Lesson started."
            : newStatus === "SUBMITTED"
              ? "Lesson handed in for marking."
              : "Status updated.",
          "success",
        );
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error ?? "Couldn't update the lesson. Please try again.", "error");
      }
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    const minutes = parseInt(timeSpent, 10);
    updateStatus("SUBMITTED", isNaN(minutes) || minutes <= 0 ? undefined : minutes);
  };

  const status = STATUS[currentStatus] ?? STATUS.NOT_STARTED;
  const started = currentStatus !== "NOT_STARTED";
  const handedIn = ["SUBMITTED", "MARKED", "COMPLETED"].includes(currentStatus);
  const practised = exercises.filter((e) => e.done).length;
  const difficulty = Math.min(Math.max(lesson.difficultyScore, 0), 100);
  const levelName = placement.currentAge.australianYear ?? `Level ${placement.currentAge.displayLabel}`;
  const path = lessonPath([subjectName(lesson.subject), `Level ${placement.currentAge.displayLabel}`, lesson.title]);
  const readText = [
    lesson.title + ".",
    young ? null : lesson.description,
    ...(lesson.learningObjectives ?? []).map((o) => o.objective),
  ]
    .filter(Boolean)
    .join(" ");

  const goals: Goal[] = [
    { label: "Start the lesson", state: started ? "done" : "current" },
    ...(exercises.length > 0
      ? [
          {
            label: `Practise (${exercises.length} set${exercises.length === 1 ? "" : "s"})`,
            state: practised >= exercises.length ? ("done" as const) : started ? ("current" as const) : ("todo" as const),
            message: started && practised < exercises.length ? `${practised} of ${exercises.length} done so far.` : undefined,
          },
        ]
      : []),
    {
      label: "Hand it in for marking",
      state: handedIn ? "done" : started && practised >= exercises.length ? "current" : "todo",
    },
  ];

  const timeField = (id: string, label: string) => (
    <div className="young-hide">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-2 dark:text-gray-300">
        {label}
      </label>
      <input
        id={id}
        type="number"
        min="1"
        max="600"
        value={timeSpent}
        onChange={(e) => setTimeSpent(e.target.value)}
        placeholder={String(lesson.estimatedMinutes)}
        className="h-11 w-32 rounded-xl border border-[#E2E8E6] bg-white px-3 text-base text-ink focus:border-[#0E7C86] dark:border-gray-600 dark:bg-gray-900 dark:text-white"
      />
      <p className="mt-1 text-xs text-ink-3 dark:text-gray-400">Suggested: {lesson.estimatedMinutes} min</p>
    </div>
  );

  const submitForm = (revision: boolean) => (
    <div className="flex flex-col gap-4 rounded-[18px] border border-[#E2E8E6] bg-[#F6F8F7] p-5 dark:border-gray-600 dark:bg-gray-700/50">
      <h3 className="text-base font-semibold text-ink dark:text-white">{revision ? "Hand in again" : "Hand in for marking"}</h3>
      {timeField(revision ? "time-spent-revision" : "time-spent", revision ? "Extra time spent (minutes), optional" : "Time spent (minutes), optional")}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={handleSubmit} disabled={loading} data-primary className={primary}>
          <Send aria-hidden className="h-5 w-5" />
          {loading ? "Handing in…" : revision ? "Confirm and hand in again" : "Confirm and hand in"}
        </button>
        <button type="button" onClick={() => setShowSubmitForm(false)} disabled={loading} className={secondary}>
          Cancel
        </button>
      </div>
    </div>
  );

  return (
    <main className="mx-auto flex w-full max-w-[1360px] flex-col gap-7 px-4 pb-12 pt-8 sm:px-10">
      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`fixed right-4 top-20 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-popover ${
            toast.type === "success" ? "bg-[#1F5C39]" : "bg-[#8A2F28]"
          }`}
        >
          {toast.message}
        </div>
      )}

      <PlayerHeader
        exitHref="/dashboard/student/assessment"
        path={path}
        segments={exercises.length > 0 ? progressSegments(exercises.length, practised, exercises.map((e) => e.done)) : undefined}
        current={Math.min(practised, Math.max(exercises.length - 1, 0))}
        readText={readText}
      />

      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-8 rounded-[24px] border border-[#E2E8E6] bg-white px-5 py-7 dark:border-gray-700 dark:bg-gray-800 sm:px-12 sm:py-10">
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-3">
                {young ? (
                  <span className="font-read text-xl text-ink-2 dark:text-gray-300">
                    {subjectName(lesson.subject)} · lesson {lesson.lessonNumber}
                  </span>
                ) : (
                  <span className="font-mono text-[13px] text-ink-2 dark:text-gray-300">
                    LESSON {lesson.lessonNumber} OF {totalLessons}
                  </span>
                )}
                <span className={`rounded-full px-3 py-1 text-sm font-medium ${status.className}`}>{status.label}</span>
              </div>
              <h1 className={`font-read font-medium leading-[1.3] text-ink dark:text-white ${young ? "text-[40px] sm:text-[48px]" : "text-[26px] sm:text-[34px]"}`}>{lesson.title}</h1>
            </div>

            {lesson.description && !young && (
              <p className="whitespace-pre-wrap font-read text-lg leading-relaxed text-ink dark:text-gray-100 sm:text-[19px]">{lesson.description}</p>
            )}

            {lesson.learningObjectives && lesson.learningObjectives.length > 0 && (
              <div className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold text-ink dark:text-white">What you will learn</h2>
                <ol className="flex flex-col gap-3">
                  {lesson.learningObjectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span aria-hidden className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#0E7C86] text-[13px] font-semibold text-white">
                        {idx + 1}
                      </span>
                      <span className="font-read text-lg leading-relaxed text-ink dark:text-gray-100">
                        {obj.objective}
                        {obj.bloomsLevel && <span className="ml-2 font-mono text-xs uppercase text-ink-3 dark:text-gray-400">{obj.bloomsLevel}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {learnHref && (
              <Link
                href={learnHref}
                className="flex min-h-[88px] items-center gap-4 rounded-[18px] border-[3px] border-[#0E7C86] bg-[#F0F9F8] px-5 py-3 transition-colors duration-150 ease-out hover:bg-[#E1F2F1] dark:border-teal-400 dark:bg-teal-900/30"
              >
                <BookOpen aria-hidden className="h-7 w-7 flex-none text-[#0E7C86] dark:text-teal-300" />
                <span className="flex flex-1 flex-col">
                  <span className="font-read text-xl font-bold text-ink dark:text-white">Learn the lesson</span>
                  <span className="text-sm text-ink-2 dark:text-gray-300">{young ? "Learn it, see it, try one." : `${TERMS.learn}, ${TERMS.seeIt} and ${TERMS.tryOne}, then the ${TERMS.quickCheck}.`}</span>
                </span>
                <ArrowRight aria-hidden className="h-6 w-6 text-[#0E7C86] dark:text-teal-300" />
              </Link>
            )}

            {exercises.length > 0 && (
              <div className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold text-ink dark:text-white">Practice</h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {exercises.map((e) => (
                    <li key={e.id}>
                      <Link
                        href={`/dashboard/student/exercises/${e.id}?back=${encodeURIComponent(lessonHref)}`}
                        className={`flex min-h-[88px] items-center gap-4 rounded-[18px] border-[3px] px-5 py-3 transition-colors duration-150 ease-out ${
                          e.done
                            ? "border-[#CFE6D8] bg-[#E9F5EE] dark:border-green-800 dark:bg-green-900/30"
                            : "border-[#E2E8E6] bg-white hover:border-[#0E7C86] dark:border-gray-600 dark:bg-gray-800"
                        }`}
                      >
                        <span className="flex flex-1 flex-col">
                          <span className="font-read text-xl font-bold text-ink dark:text-white">{e.title}</span>
                          <span className="text-sm text-ink-2 dark:text-gray-300">
                            {e.questionCount} question{e.questionCount === 1 ? "" : "s"}
                            {e.done && " · Done"}
                          </span>
                        </span>
                        {e.done ? (
                          <Check aria-hidden className="h-6 w-6 text-[#2E7D4F] dark:text-green-300" />
                        ) : (
                          <ArrowRight aria-hidden className="h-6 w-6 text-[#0E7C86] dark:text-teal-300" />
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Status flow */}
            <div className="flex flex-col gap-4 border-t border-[#E2E8E6] pt-6 dark:border-gray-700">
              {currentStatus === "NOT_STARTED" && (
                <div className="flex flex-wrap items-center gap-4">
                  {!young && <p className="text-[15px] text-ink-2 dark:text-gray-300">About {lesson.estimatedMinutes} minutes.</p>}
                  <button type="button" onClick={() => updateStatus("IN_PROGRESS")} disabled={loading} data-primary className={`${primary} ml-auto`}>
                    {loading ? "Starting…" : "Start lesson"}
                    <ArrowRight aria-hidden className="h-5 w-5" />
                  </button>
                </div>
              )}

              {currentStatus === "IN_PROGRESS" &&
                (showSubmitForm ? (
                  submitForm(false)
                ) : (
                  <div className="flex flex-wrap items-center gap-4">
                    <p className="text-[15px] text-ink-2 dark:text-gray-300">When the work is finished, hand it in for your tutor to mark.</p>
                    <button type="button" onClick={() => setShowSubmitForm(true)} disabled={loading} data-primary className={`${primary} ml-auto`}>
                      <Send aria-hidden className="h-5 w-5" />
                      Hand in for marking
                    </button>
                  </div>
                ))}

              {currentStatus === "SUBMITTED" && (
                <p role="status" className="flex items-center gap-3 rounded-[18px] border-2 border-[#F0DFA6] bg-[#FCF5DD] px-5 py-4 text-[15px] text-[#6B4E06] dark:border-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200">
                  <Clock aria-hidden className="h-5 w-5 flex-none" />
                  Waiting for marking. Your tutor will look at this lesson soon.
                </p>
              )}

              {(currentStatus === "MARKED" || currentStatus === "COMPLETED") && (
                <p className="flex items-center gap-3 rounded-[18px] border-2 border-[#BFE3CD] bg-[#E9F5EE] px-5 py-4 text-[15px] text-[#1F5C39] dark:border-green-800 dark:bg-green-900/30 dark:text-green-200">
                  <Check aria-hidden className="h-5 w-5 flex-none" />
                  This lesson has been marked{completion?.gradedBy ? ` by ${completion.gradedBy.name ?? "your tutor"}` : ""}.
                </p>
              )}

              {currentStatus === "NEEDS_REVISION" && (
                <>
                  <p className="rounded-[18px] border-2 border-[#F2D3AE] bg-[#FDF1E6] px-5 py-4 text-[15px] text-[#7A3F0B] dark:border-orange-800 dark:bg-orange-900/30 dark:text-orange-200">
                    This lesson needs another try. Read your tutor&apos;s notes, make the changes, then hand it in again.
                  </p>
                  {showSubmitForm ? (
                    submitForm(true)
                  ) : (
                    <button type="button" onClick={() => setShowSubmitForm(true)} disabled={loading} data-primary className={`${primary} ml-auto`}>
                      <Send aria-hidden className="h-5 w-5" />
                      Hand in again
                    </button>
                  )}
                </>
              )}
            </div>
          </section>

          <nav aria-label="Other lessons" className="flex items-center justify-between gap-3">
            {prevLesson ? (
              <Link href={`${lessonBasePath}/${prevLesson.id}`} className={secondary} title={prevLesson.title}>
                <ChevronLeft aria-hidden className="h-4 w-4" />
                Lesson {prevLesson.lessonNumber}
              </Link>
            ) : (
              <span />
            )}
            {nextLesson && (
              <Link href={`${lessonBasePath}/${nextLesson.id}`} className={secondary} title={nextLesson.title}>
                Lesson {nextLesson.lessonNumber}
                <ChevronRight aria-hidden className="h-4 w-4" />
              </Link>
            )}
          </nav>
        </div>

        <aside className="flex flex-col gap-5" aria-label="Goals, tools and lesson details">
          <GoalsCard goals={goals} />
          <ToolsCard fractionStrips={lesson.subject === "MATHEMATICS"} />
          {currentStatus === "IN_PROGRESS" && <BreakPrompt />}

          {(currentStatus === "MARKED" || currentStatus === "NEEDS_REVISION") && completion?.percentageScore != null && (
            <PanelCard title="Your score">
              <p className="text-3xl font-semibold text-ink dark:text-white">{Math.round(completion.percentageScore)}%</p>
            </PanelCard>
          )}

          {completion?.feedback && (
            <PanelCard title="Notes from your tutor">
              <p className="whitespace-pre-wrap font-read text-base leading-relaxed text-ink dark:text-gray-100">{completion.feedback}</p>
              {completion.gradedBy && <p className="text-sm text-ink-2 dark:text-gray-300">{completion.gradedBy.name ?? "Your tutor"}</p>}
            </PanelCard>
          )}

          <PanelCard title="About this lesson">
            <dl className="flex flex-col gap-2.5">
              <div className={info}>
                <dt className={infoLabel}>Level</dt>
                <dd className={infoValue}>{levelName}</dd>
              </div>
              {!young && (
                <>
                  <div className={info}>
                    <dt className={infoLabel}>Time</dt>
                    <dd className={infoValue}>About {lesson.estimatedMinutes} min</dd>
                  </div>
                  <div className={info}>
                    <dt className={infoLabel}>Difficulty</dt>
                    <dd className={infoValue}>{difficulty >= 75 ? "Challenging" : difficulty >= 50 ? "Moderate" : "Foundational"}</dd>
                  </div>
                </>
              )}
              <div className={info}>
                <dt className={infoLabel}>Lessons mastered at this level</dt>
                <dd className={infoValue}>{placement.lessonsCompleted} of {placement.lessonsRequired}</dd>
              </div>
              {lesson.strandArea && !young && (
                <div className={info}>
                  <dt className={infoLabel}>Strand</dt>
                  <dd className={infoValue}>{lesson.strandArea}</dd>
                </div>
              )}
              {lesson.curriculumCode && !young && (
                <div className={info}>
                  <dt className={infoLabel}>Curriculum code</dt>
                  <dd className={`${infoValue} font-mono`}>{lesson.curriculumCode}</dd>
                </div>
              )}
              {completion?.startedAt && (
                <div className={info}>
                  <dt className={infoLabel}>Started</dt>
                  <dd className={infoValue}>{shortDate(completion.startedAt)}</dd>
                </div>
              )}
              {completion?.completedAt && (
                <div className={info}>
                  <dt className={infoLabel}>Handed in</dt>
                  <dd className={infoValue}>{shortDate(completion.completedAt)}</dd>
                </div>
              )}
              {completion?.timeSpentMinutes != null && (
                <div className={info}>
                  <dt className={infoLabel}>Time spent</dt>
                  <dd className={infoValue}>{completion.timeSpentMinutes} min</dd>
                </div>
              )}
            </dl>
            {placement.readyForPromotion && (
              <p className="rounded-xl bg-[#E9F5EE] px-3.5 py-3 text-sm text-[#1F5C39] dark:bg-green-900/30 dark:text-green-200">Ready for promotion.</p>
            )}
          </PanelCard>
        </aside>
      </div>
    </main>
  );
}

"use client";
// @featuretrace:lesson-plans — The student's online lesson, one screen at a time: Learn → See it → Try one → Quick Check (by age tier).
// Layer: frontend
// Data flow: page (studentView only) → lessonScreens → GET ?revealed=1 (worked answers), POST TRY / OPENED → /api/v1/student-lessons/[lessonId] (centre-scoped)
// Related: lib/curriculum/student-lesson.ts
//          app/api/v1/student-lessons/[lessonId]/route.ts
//          components/exercises/player/PlayerHeader.tsx
// Tests: tests/api/student-lesson-page.test.ts
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Play } from "lucide-react";
import { PlayerHeader } from "@/components/exercises/player/PlayerHeader";
import { lessonPath, progressSegments, subjectName } from "@/lib/exercise-player";
import { lessonScreens, screenText, type LessonScreen, type TryResult } from "@/lib/curriculum/student-lesson";
import type { StudentLessonPlan } from "@/lib/curriculum/lesson-plan";
import type { StudentTier } from "@/lib/student-band";
import { TERMS } from "@/lib/curriculum/terms";
import { FormMessage } from "@/components/ui/Banner";

export interface StudentLessonProps {
  lessonId: string;
  title: string;
  subject: string;
  plan: StudentLessonPlan;
  tier: StudentTier;
  /** The plan item it was opened from (opening and Try one are noted on it). */
  itemId: string | null;
  /** Null when there is no Quick Check, or the student can only read (session ended for them / not running). */
  quickCheckHref: string | null;
  /** Why the Quick Check is closed, when it is. */
  readOnlyNote: string | null;
  backHref: string;
}

const PART_TITLE: Record<LessonScreen["part"], string> = { learn: TERMS.learn, see: TERMS.seeIt, try: TERMS.tryOne, check: TERMS.quickCheck };
const PRIMARY =
  "inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#0E7C86] px-7 text-lg font-semibold text-white hover:bg-[#0B6A73] disabled:cursor-not-allowed disabled:opacity-50";
const SECONDARY =
  "inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E2E8E6] bg-white px-4 text-[15px] text-ink hover:border-[#D9D4CA] dark:border-gray-600 dark:bg-gray-800 dark:text-white";

export default function StudentLessonClient({ lessonId, title, subject, plan, tier, itemId, quickCheckHref, readOnlyNote, backHref }: StudentLessonProps) {
  const young = tier === "tier1";
  const [shown, setShown] = useState<StudentLessonPlan>(plan);
  const screens = lessonScreens(shown, tier);
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState("");
  const [wrong, setWrong] = useState(0);
  const [result, setResult] = useState<TryResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const screen = screens[Math.min(at, screens.length - 1)];
  const item = itemId ? `item=${encodeURIComponent(itemId)}` : "";
  const api = `/api/v1/student-lessons/${lessonId}`;

  // Opening the lesson from a plan item is noted for the tutor (once; the server refuses when the session isn't running).
  useEffect(() => {
    if (itemId && !readOnlyNote) {
      void fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "OPENED", planItemId: itemId }) }).catch(() => {});
    }
  }, [api, itemId, readOnlyNote]);

  async function reveal(): Promise<void> {
    setError(null);
    const res = await fetch(`${api}?revealed=1${item ? `&${item}` : ""}`).catch(() => null);
    if (!res?.ok) return setError("Couldn't show the answer. Please try again.");
    setShown(((await res.json()) as { plan: StudentLessonPlan }).plan);
  }

  async function check(): Promise<void> {
    setBusy(true);
    setError(null);
    const res = await fetch(api, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "TRY", answer, wrongSoFar: wrong, ...(itemId ? { planItemId: itemId } : {}) }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setError(((await res?.json().catch(() => null)) as { error?: string } | null)?.error ?? "Couldn't check that. Please try again.");
    const r = (await res.json()) as TryResult;
    if (r.correct === false && r.shown === null) setWrong((n) => n + 1);
    setResult(r);
  }

  const body = young ? "font-read text-2xl leading-relaxed" : "font-read text-lg leading-relaxed sm:text-[19px]";
  const textCls = `${body} text-ink dark:text-gray-100`;
  const tryQuestion = shown.guided.items?.[0] ?? shown.independent.items?.[0];
  const firstExample = shown.teach.workedExamples[0];
  const finishedTry = result !== null && (result.correct === true || result.shown !== null);
  const isLast = at >= screens.length - 1;

  return (
    <main id="main-content" className="scroll-mt-20 mx-auto flex w-full max-w-[960px] flex-col gap-7 px-4 pb-12 pt-8 sm:px-10">
      <PlayerHeader
        exitHref={backHref}
        exitLabel="Back"
        path={lessonPath([subjectName(subject), title])}
        segments={progressSegments(screens.length, at, screens.map((_, i) => i < at))}
        current={at}
        readText={screenText(shown, screen)}
        readLabel={young ? "Read to me" : undefined}
      />

      {readOnlyNote && (
        <p className="rounded-xl border border-[#E2E8E6] bg-white px-4 py-3 text-ink-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">{readOnlyNote}</p>
      )}

      <section aria-labelledby="lesson-part" className="flex flex-col gap-6 rounded-[24px] border border-[#E2E8E6] bg-white px-5 py-7 dark:border-gray-700 dark:bg-gray-800 sm:px-12 sm:py-10">
        <h1 id="lesson-part" className={`font-semibold text-ink dark:text-white ${young ? "text-[36px]" : "text-[28px]"}`}>
          {PART_TITLE[screen.part]}
        </h1>

        {screen.part === "learn" && (
          <div className="flex flex-col gap-5">
            {screen.objective && <p className={`${textCls} font-semibold`}>{shown.objective}</p>}
            {screen.objective && (
              <ul className={`${textCls} list-disc space-y-1 pl-6`}>
                {shown.successCriteria.map((c) => <li key={c}>{c}</li>)}
              </ul>
            )}
            {screen.explain && <p className={textCls}>{shown.teach.explain}</p>}
            {screen.words && screen.words.length > 0 && (
              <dl className="flex flex-col gap-3">
                {!young && <h2 className="text-lg font-semibold text-ink dark:text-white">New words</h2>}
                {screen.words.map((w) => (
                  <div key={w.word} className="rounded-xl bg-[#F0F9F8] px-4 py-3 dark:bg-teal-900/30">
                    <dt className={`${textCls} font-semibold`}>{w.word}</dt>
                    <dd className={textCls}>{w.meaning}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}

        {screen.part === "see" &&
          screen.examples.map((i) => {
            const w = shown.teach.workedExamples[i];
            return (
              <div key={i} className="flex flex-col gap-3 border-t border-[#E2E8E6] pt-4 first:border-0 first:pt-0 dark:border-gray-700">
                <p className={`${textCls} font-semibold`}>{w.problem}</p>
                <ol className={`${textCls} list-decimal space-y-1 pl-6`}>
                  {w.steps.map((s, k) => <li key={k}>{s}</li>)}
                </ol>
                {w.answer ? (
                  <p className="rounded-xl bg-[#E9F5EE] px-4 py-3 font-read text-lg font-semibold text-[#1F5C39] dark:bg-green-900/30 dark:text-green-200">Answer: {w.answer}</p>
                ) : (
                  <button type="button" onClick={() => void reveal()} className={`${SECONDARY} self-start`}>
                    Show the answer
                  </button>
                )}
              </div>
            );
          })}

        {screen.part === "try" && tryQuestion && (
          <div className="flex flex-col gap-4">
            <p className={`${textCls} font-semibold`}>{tryQuestion.prompt}</p>
            <label htmlFor="try-answer" className="text-[15px] font-medium text-ink-2 dark:text-gray-300">Your answer</label>
            <input
              id="try-answer"
              value={answer}
              maxLength={200}
              disabled={finishedTry}
              onChange={(e) => setAnswer(e.target.value)}
              className="h-14 w-full max-w-md rounded-xl border-2 border-[#E2E8E6] bg-white px-4 font-read text-xl text-ink focus:border-[#0E7C86] dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            />
            {!finishedTry && (
              <button type="button" disabled={busy || answer.trim() === ""} onClick={() => void check()} className={`${PRIMARY} self-start`}>
                <Check aria-hidden className="h-5 w-5" />
                {busy ? "Checking…" : "Check my answer"}
              </button>
            )}
            <div role="status" aria-live="polite" className="flex flex-col gap-2">
              {result?.correct === true && <p className={`${textCls} text-[#1F5C39] dark:text-green-200`}>That&apos;s right! {result.shown}</p>}
              {result?.hint && firstExample && (
                <div className="rounded-xl bg-[#FCF5DD] px-4 py-3 text-[#6B4E06] dark:bg-yellow-900/30 dark:text-yellow-200">
                  <p className="font-read text-lg">Not yet. Look at this example again, then have another go.</p>
                  <p className="font-read text-lg font-semibold">{firstExample.problem}</p>
                  <ol className="list-decimal pl-6 font-read text-lg">{firstExample.steps.map((s, k) => <li key={k}>{s}</li>)}</ol>
                </div>
              )}
              {result?.correct === false && result.shown && <p className={textCls}>Here is the answer: {result.shown}</p>}
              {result?.correct === null && result.shown && <p className={textCls}>Check your answer against this: {result.shown}</p>}
            </div>
          </div>
        )}

        {screen.part === "check" && (
          <div className="flex flex-col gap-4">
            {quickCheckHref ? (
              <>
                <p className={textCls}>Now show what you know in the {TERMS.quickCheck}.</p>
                <Link href={quickCheckHref} data-primary className={`${PRIMARY} self-start`}>
                  <Play aria-hidden className="h-5 w-5" />
                  Start the {TERMS.quickCheck}
                </Link>
              </>
            ) : (
              <p className={textCls}>{readOnlyNote ?? "Your tutor will tell you what to do next."}</p>
            )}
          </div>
        )}

        <FormMessage size="inherit">{error}</FormMessage>
      </section>

      <nav aria-label="Lesson screens" className="flex flex-wrap items-center gap-3">
        {at > 0 && (
          <button type="button" onClick={() => setAt(at - 1)} className={SECONDARY}>
            <ArrowLeft aria-hidden className="h-4 w-4" />
            Back
          </button>
        )}
        {!isLast && screen.part !== "check" && (
          <button type="button" onClick={() => setAt(screens.length - 1)} className={`${SECONDARY} ml-auto`}>
            Skip to the {TERMS.quickCheck}
          </button>
        )}
        {!isLast && (
          <button type="button" onClick={() => setAt(at + 1)} data-primary className={`${PRIMARY} ${screen.part === "check" ? "ml-auto" : ""}`}>
            Next
            <ArrowRight aria-hidden className="h-5 w-5" />
          </button>
        )}
      </nav>
    </main>
  );
}

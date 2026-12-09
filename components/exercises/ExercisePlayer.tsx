"use client";
// @featuretrace:exercise-item-check — Student lesson player: one question at a time, Check per item (server-graded), then hand in.
// Layer: frontend
// Data flow: page (publicQuestions) → ExercisePlayer → POST start → POST check (per item, verdict only) → POST submit (gradeAnswers)
// Related: app/api/v1/exercises/[id]/check/route.ts
//          app/dashboard/student/exercises/[id]/page.tsx
//          lib/exercise-player.ts
// Tests: tests/api/exercise-grading.test.ts, tests/api/lesson-player.test.ts
import { useCallback, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lightbulb } from "lucide-react";
import { AUTO_GRADABLE_TYPES, resumedSupport, type PublicQuestion } from "@/lib/exercises";
import {
  fractionsIn,
  isFractionQuestion,
  goalMessage,
  goalTarget,
  itemFeedback,
  optionLetter,
  progressSegments,
  speechText,
  type Feedback,
} from "@/lib/exercise-player";
import { PlayerHeader } from "./player/PlayerHeader";
import { FeedbackPanel, FractionVisual, GoalsCard, HandedInTries, ITEM_STATE_CLASS, OptionButton, type Goal, type ItemState } from "./player/parts";
import { ToolsCard } from "./player/ToolsCard";
import { BreakPrompt } from "./player/BreakPrompt";

type Answer = { selectedOption?: number; answer?: string };
/** `attempt.itemSupport` (R2-8): tries per question, shown after hand-in. */
type Result = { autoGraded: boolean; score: number | null; maxScore: number; percentageScore: number | null; attempt?: { itemSupport?: unknown } | null };
/** Per item: right on a Check, saved for the tutor, or moved past. */
type ItemOutcome = "correct" | "saved" | "skipped" | "shown";
type Checked = { index: number; feedback: Feedback; correct: boolean | null; answerKey: string };

interface Props {
  exercise: {
    id: string;
    title: string;
    instructions: string | null;
    exerciseType: string;
    maxScore: number;
    timeLimit: number | null;
    lessonTitle: string;
    questions: PublicQuestion[];
  };
  /** "Mathematics · Level 7.1 · Fractions" (falls back to the lesson title). */
  path?: string;
  homeworkAssignmentId?: string;
  sessionEnrollmentId?: string;
  /** Where "back" goes (defaults to homework). */
  backTo?: { href: string; label: string };
  lastResult: { score: number | null; maxScore: number; status: string; submittedAt: string | null } | null;
  /** Ages 5–8 (R2-8 item 4): a hint is one sentence and can be read aloud. */
  young?: boolean;
}

const hasAnswer = (a: Answer | undefined) => a !== undefined && (a.selectedOption !== undefined || (a.answer ?? "").trim() !== "");
const keyOf = (a: Answer | undefined) => JSON.stringify(a ?? {});
/** Types answered in one line; the rest (LONG_ANSWER, MATCHING, WORKSHEET, unknown) get a text area for the tutor. */
const ONE_LINE_TYPES = ["FILL_IN_BLANK", "SHORT_ANSWER", "NUMERICAL", "MULTIPLE_CHOICE"];

const card = "rounded-[24px] border border-[#E2E8E6] bg-white px-5 py-7 dark:border-gray-700 dark:bg-gray-800 sm:px-12 sm:py-10";
const primaryBase =
  "flex h-[60px] items-center gap-2.5 rounded-2xl px-9 text-[19px] font-semibold transition-colors duration-150 ease-out disabled:cursor-not-allowed";
const tealButton =
  "bg-[#0E7C86] text-white hover:bg-[#0B6A73] disabled:bg-[#E2E8E6] disabled:text-ink-3 dark:disabled:bg-gray-700 dark:disabled:text-gray-300";

export default function ExercisePlayer({ exercise, path, homeworkAssignmentId, sessionEnrollmentId, lastResult, backTo, young = false }: Props) {
  const router = useRouter();
  const total = exercise.questions.length;
  const gradable = AUTO_GRADABLE_TYPES.includes(exercise.exerciseType);
  const exitHref = backTo?.href ?? "/dashboard/student/homework";
  const headerPath = path || exercise.lessonTitle;

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [outcomes, setOutcomes] = useState<Record<number, ItemOutcome>>({});
  const [checked, setChecked] = useState<Checked | null>(null);
  const [tries, setTries] = useState<Record<number, number>>({});
  const [hintOpen, setHintOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  // Per-question time: the question on screen accrues the elapsed time (event handlers only).
  const times = useRef<Record<number, number>>({});
  const active = useRef<{ index: number; since: number } | null>(null);
  const startedAt = useRef(0);
  const flushTime = useCallback(() => {
    if (!active.current) return;
    const { index: i, since } = active.current;
    times.current[i] = (times.current[i] ?? 0) + (Date.now() - since);
    active.current = null;
  }, []);
  const showQuestion = useCallback(
    (i: number) => {
      flushTime();
      active.current = { index: i, since: Date.now() };
      setIndex(i);
      setChecked(null);
      setHintOpen(false);
    },
    [flushTime],
  );

  const right = Object.values(outcomes).filter((o) => o === "correct").length;
  const answered = Object.values(answers).filter(hasAnswer).length;
  const target = goalTarget(total);
  const goalMet = gradable ? right >= target : answered >= total;
  const goals: Goal[] = [
    { label: "Start the exercise", state: attemptId || result ? "done" : "current" },
    gradable
      ? {
          label: `Get ${target} of ${total} right`,
          state: result || goalMet ? "done" : attemptId ? "current" : "todo",
          message: attemptId && !result ? goalMessage(right, target) : undefined,
        }
      : {
          label: `Answer all ${total} question${total === 1 ? "" : "s"}`,
          state: result || goalMet ? "done" : attemptId ? "current" : "todo",
          message: attemptId && !result ? `${answered} answered so far.` : undefined,
        },
    { label: "Hand it in", state: result ? "done" : attemptId && goalMet ? "current" : "todo" },
  ];
  // Fraction strips only while a question about fractions is on screen (WF-13), not on every numeric question.
  const usesFractions = attemptId !== null && !result && isFractionQuestion(exercise.questions[index]);
  const side = (
    <aside className="flex flex-col gap-5" aria-label="Goals and tools">
      <GoalsCard goals={goals} />
      <ToolsCard fractionStrips={usesFractions} />
      {attemptId && !result && <BreakPrompt />}
    </aside>
  );
  const layout = (header: ReactNode, main: ReactNode) => (
    <div className="flex flex-col gap-7">
      {header}
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        {main}
        {side}
      </div>
    </div>
  );
  const errorBox = error && (
    <p role="alert" className="rounded-xl border border-[#F2C4BF] bg-[#FDECEA] px-4 py-3 text-[#8A2F28] dark:border-red-800 dark:bg-red-900/30 dark:text-red-200">
      {error}
    </p>
  );

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/exercises/${exercise.id}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ homeworkAssignmentId, sessionEnrollmentId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not start the exercise");
      setAttemptId(json.data.id);
      // R2-8: a resumed attempt keeps its tries and its shown answers (the server counts on from the same rows).
      const resumed = resumedSupport(json.data.itemSupport);
      setTries(resumed.tries);
      setOutcomes(Object.fromEntries(resumed.shown.map((i) => [i, "shown" as const])));
      startedAt.current = Date.now();
      showQuestion(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the exercise");
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (!attemptId) return;
    flushTime();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/exercises/${exercise.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          answers: exercise.questions.map((_, i) => ({ questionIndex: i, ...answers[i] })),
          timeSpent: Math.round((Date.now() - startedAt.current) / 1000),
          questionTimes: exercise.questions.map((_, i) => ({
            questionIndex: i,
            timeSpentSeconds: Math.round((times.current[i] ?? 0) / 1000),
          })),
        }),
      });
      const json = await res.json();
      if (res.status === 409) {
        setError("This attempt was already handed in.");
        router.refresh();
        return;
      }
      if (!res.ok) throw new Error(json.error || "Could not hand it in");
      setResult(json.data);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not hand it in");
    } finally {
      setBusy(false);
    }
  }

  async function check() {
    if (!attemptId) return;
    const q = exercise.questions[index];
    const answer = answers[index];
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/exercises/${exercise.id}/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, questionIndex: index, answer }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not check this answer");
      const verdict: {
        gradable: boolean;
        correct: boolean | null;
        explanation: string | null;
        invalid?: boolean;
        wrongTries?: number;
        hint?: string | null;
        shown?: { answer: string; explanation: string | null } | null;
      } = json.data;
      // R2-8: text in a number box is not a try.
      if (verdict.invalid) {
        setError("Type a number, like 12.");
        return;
      }
      const feedback = itemFeedback({ exerciseType: exercise.exerciseType, question: q.question, type: q.type }, verdict);
      setChecked({ index, feedback, correct: verdict.gradable ? verdict.correct : null, answerKey: keyOf(answer) });
      if (!verdict.gradable) setOutcomes((o) => ({ ...o, [index]: "saved" }));
      else if (verdict.shown) setOutcomes((o) => ({ ...o, [index]: "shown" }));
      else if (verdict.correct) setOutcomes((o) => ({ ...o, [index]: "correct" }));
      else setTries((t) => ({ ...t, [index]: (t[index] ?? 0) + 1 }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check this answer");
    } finally {
      setBusy(false);
    }
  }

  function next() {
    if (!outcomes[index]) setOutcomes((o) => ({ ...o, [index]: "skipped" }));
    if (index + 1 < total) showQuestion(index + 1);
    else void submit();
  }

  // ── Handed in ──────────────────────────────────────────────────────────────
  if (result) {
    return layout(
      <PlayerHeader exitHref={exitHref} exitLabel="Exit" path={headerPath} />,
      <section className={`${card} flex flex-col gap-6`} aria-live="polite">
        <span className="font-mono text-[13px] text-ink-2 dark:text-gray-300">HANDED IN</span>
        <h1 className="font-read text-[28px] font-bold leading-tight text-ink dark:text-white sm:text-[34px]">{exercise.title}</h1>
        {result.autoGraded ? (
          <p className="font-read text-xl text-ink dark:text-gray-100">
            Score: <strong>{result.score} / {result.maxScore}</strong>
            {result.percentageScore !== null && ` (${Math.round(result.percentageScore)}%)`}
          </p>
        ) : (
          <p className="font-read text-xl text-ink dark:text-gray-100">Your answers are waiting for your tutor to mark them.</p>
        )}
        <HandedInTries total={total} support={result.attempt?.itemSupport} />
        <Link href={exitHref} data-primary className={`${primaryBase} w-fit ${tealButton}`}>
          Back to {backTo?.label ?? "homework"}
          <ArrowRight aria-hidden className="h-5 w-5" />
        </Link>
      </section>,
    );
  }

  // ── Before starting ────────────────────────────────────────────────────────
  if (!attemptId) {
    return layout(
      <PlayerHeader exitHref={exitHref} exitLabel="Exit" path={headerPath} readText={exercise.instructions ?? undefined} />,
      <section className={`${card} flex flex-col gap-6`}>
        {errorBox}
        <span className="font-mono text-[13px] text-ink-2 dark:text-gray-300">
          {total} QUESTION{total === 1 ? "" : "S"} · {exercise.maxScore} MARKS
        </span>
        <h1 className="font-read text-[28px] font-bold leading-tight text-ink dark:text-white sm:text-[34px]">{exercise.title}</h1>
        {exercise.instructions && <p className="font-read text-lg leading-relaxed text-ink-2 dark:text-gray-200 sm:text-xl">{exercise.instructions}</p>}
        {(exercise.timeLimit || lastResult) && (
          <ul className="space-y-1 text-[15px] text-ink-2 dark:text-gray-300">
            {exercise.timeLimit && <li>Suggested time: {exercise.timeLimit} minutes</li>}
            {lastResult && (
              <li>
                Last attempt:{" "}
                {lastResult.score !== null ? `${lastResult.score} / ${lastResult.maxScore}` : lastResult.status.replace(/_/g, " ").toLowerCase()}
              </li>
            )}
          </ul>
        )}
        <button type="button" onClick={start} disabled={busy || total === 0} data-primary className={`${primaryBase} w-fit ${tealButton}`}>
          {busy ? "Starting…" : lastResult ? "Try again" : "Start"}
          <ArrowRight aria-hidden className="h-5 w-5" />
        </button>
      </section>,
    );
  }

  // ── One question ───────────────────────────────────────────────────────────
  const q = exercise.questions[index];
  const a = answers[index];
  const outcome = outcomes[index];
  const shown = checked?.index === index ? checked : null;
  // "shown": the tries ran out and the worked answer is on screen; the question is finished but not counted right.
  const isRight = outcome === "correct" || outcome === "saved" || outcome === "shown";
  const sameAsChecked = shown !== null && shown.answerKey === keyOf(a);
  // Wrong-answer feedback stays only while the checked answer is unchanged; a new pick is a retry.
  const feedback = shown && (shown.correct !== false || sameAsChecked || outcome === "shown") ? shown.feedback : null;
  const wrongNow = shown?.correct === false && sameAsChecked && outcome !== "shown";
  const stateFor = (selected: boolean): ItemState =>
    !selected ? "idle" : outcome === "correct" ? "correct" : wrongNow ? "incorrect" : "selected";
  const setAnswer = (value: Answer) => {
    if (isRight) return; // locked once right or saved
    setAnswers((prev) => ({ ...prev, [index]: value }));
  };
  const last = index + 1 === total;
  const visualFractions = q.type === "fraction" || exercise.exerciseType === "NUMERICAL" ? fractionsIn(q.question) : [];
  const hint = typeof q.hint === "string" && q.hint.trim() ? q.hint : null;
  const options = exercise.exerciseType === "MULTIPLE_CHOICE" && Array.isArray(q.options) ? q.options.map(String) : null;
  const labelId = `q-${index}-label`;
  const shortOptions = options !== null && options.length === 4 && options.every((o) => o.length <= 6);

  // Primary: Check (gradable, until right) → Next question. Tutor-marked types go straight to Next.
  const checking = gradable && !isRight;
  const primaryLabel = checking ? (busy ? "Checking…" : "Check") : busy && last ? "Handing in…" : last ? "Finish and hand in" : "Next question";

  return layout(
    <PlayerHeader
      exitHref={exitHref}
      exitLabel="Exit"
      path={headerPath}
      segments={progressSegments(total, index, exercise.questions.map((_, i) => !!outcomes[i]))}
      current={index}
      readText={speechText(q.question, options ?? undefined, feedback)}
    />,
    <section className={`${card} flex flex-col gap-8`} aria-labelledby={labelId}>
      {errorBox}
      <div className="flex flex-col gap-2.5">
        <span className="font-mono text-[13px] text-ink-2 dark:text-gray-300">
          QUESTION {index + 1} OF {total}
        </span>
        <h1 id={labelId} className="font-read text-[26px] font-medium leading-[1.3] text-ink dark:text-white sm:text-[34px]">
          {q.question}
        </h1>
      </div>

      {visualFractions.length > 0 && <FractionVisual fractions={visualFractions} />}

      {options ? (
        <div role="group" aria-labelledby={labelId} className={`grid gap-4 ${shortOptions ? "grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-2"}`}>
          {options.map((opt, o) => (
            <OptionButton
              key={o}
              letter={optionLetter(o)}
              label={opt}
              state={stateFor(a?.selectedOption === o)}
              onPick={() => setAnswer({ selectedOption: o })}
              disabled={isRight && a?.selectedOption !== o}
            />
          ))}
        </div>
      ) : ONE_LINE_TYPES.includes(exercise.exerciseType) ? (
        <input
          aria-labelledby={labelId}
          readOnly={isRight}
          className={`h-[88px] w-full rounded-[18px] border-[3px] px-6 font-read text-[26px] font-bold text-ink outline-none transition-colors duration-150 ease-out placeholder:font-normal placeholder:text-ink-3 focus-visible:ring-4 focus-visible:ring-[#0E7C86]/40 dark:text-white dark:placeholder:text-gray-400 sm:text-[30px] ${ITEM_STATE_CLASS[stateFor(hasAnswer(a))]}`}
          inputMode={exercise.exerciseType === "NUMERICAL" ? "decimal" : undefined}
          placeholder={exercise.exerciseType === "NUMERICAL" ? "Type a number" : "Type your answer"}
          value={a?.answer ?? ""}
          onChange={(e) => setAnswer({ answer: e.target.value })}
        />
      ) : (
        <div className="flex flex-col gap-2">
          {exercise.exerciseType === "WORKSHEET" && (
            <p className="font-read text-lg text-ink-2 dark:text-gray-300">Complete this on paper and hand it to your tutor. Add any notes below.</p>
          )}
          <textarea
            aria-labelledby={labelId}
            rows={exercise.exerciseType === "LONG_ANSWER" ? 8 : 4}
            className={`w-full rounded-[18px] border-[3px] px-5 py-4 font-read text-xl text-ink outline-none transition-colors duration-150 ease-out focus-visible:ring-4 focus-visible:ring-[#0E7C86]/40 dark:text-white ${ITEM_STATE_CLASS[stateFor(hasAnswer(a))]}`}
            value={a?.answer ?? ""}
            onChange={(e) => setAnswer({ answer: e.target.value })}
          />
        </div>
      )}

      {feedback && <FeedbackPanel feedback={feedback} readAloud={young} />}
      {hint && hintOpen && !feedback && (
        <p className="rounded-[18px] border-2 border-[#CDE7E6] bg-[#F0F9F8] px-5 py-4 font-read text-lg text-ink dark:border-teal-800 dark:bg-teal-900/30 dark:text-gray-100">
          {hint}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        {hint && !isRight && (
          <button
            type="button"
            aria-expanded={hintOpen}
            onClick={() => setHintOpen(!hintOpen)}
            className="flex h-[52px] items-center gap-2 rounded-[14px] px-[18px] text-base text-ink-2 hover:bg-[#F3F1EC] dark:text-gray-300 dark:hover:bg-gray-700"
          >
            <Lightbulb aria-hidden className="h-5 w-5" />
            {hintOpen ? "Hide the hint" : "Show a hint"}
          </button>
        )}
        {checking && (tries[index] ?? 0) > 0 && (
          <button
            type="button"
            onClick={next}
            disabled={busy}
            className="flex h-[52px] items-center rounded-[14px] px-[18px] text-base text-ink-2 underline-offset-4 hover:underline dark:text-gray-300"
          >
            {last ? "Hand in without this one" : "Skip this one for now"}
          </button>
        )}
        <button
          type="button"
          onClick={checking ? check : next}
          disabled={busy || (checking && (!hasAnswer(a) || wrongNow))}
          data-primary
          className={`${primaryBase} ml-auto ${checking ? tealButton : "bg-[#2E7D4F] text-white hover:bg-[#276B43] disabled:opacity-70"}`}
        >
          {primaryLabel}
          <ArrowRight aria-hidden className="h-5 w-5" />
        </button>
      </div>
    </section>,
  );
}

"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PublicQuestion } from "@/lib/exercises";

type Answer = { selectedOption?: number; answer?: string };

type Result = { autoGraded: boolean; score: number | null; maxScore: number; percentageScore: number | null };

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
  homeworkAssignmentId?: string;
  sessionEnrollmentId?: string;
  /** Where "back" goes after submitting (defaults to homework). */
  backTo?: { href: string; label: string };
  lastResult: { score: number | null; maxScore: number; status: string; submittedAt: string | null } | null;
}

const inputClass =
  "w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function ExercisePlayer({ exercise, homeworkAssignmentId, sessionEnrollmentId, lastResult, backTo }: Props) {
  const router = useRouter();
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  // Per-question time: whichever question last had focus accrues the elapsed time.
  const times = useRef<Record<number, number>>({});
  const active = useRef<{ index: number; since: number } | null>(null);
  const startedAt = useRef(0);

  // Event-handler-only timing; useCallback keeps Date.now() out of the render path.
  const flushTime = useCallback(() => {
    if (!active.current) return;
    const { index, since } = active.current;
    times.current[index] = (times.current[index] ?? 0) + (Date.now() - since);
    active.current = null;
  }, []);
  const focusQuestion = useCallback(
    (index: number) => {
      if (active.current?.index === index) return;
      flushTime();
      active.current = { index, since: Date.now() };
    },
    [flushTime]
  );
  const elapsedSeconds = useCallback(() => Math.round((Date.now() - startedAt.current) / 1000), []);
  const setAnswer = (index: number, value: Answer) => setAnswers((prev) => ({ ...prev, [index]: value }));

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
      startedAt.current = Date.now();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the exercise");
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!attemptId) return;
    const unanswered = exercise.questions.length - Object.keys(answers).length;
    if (unanswered > 0 && !confirm(`${unanswered} question(s) unanswered. Submit anyway?`)) return;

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
          timeSpent: elapsedSeconds(),
          questionTimes: exercise.questions.map((_, i) => ({
            questionIndex: i,
            timeSpentSeconds: Math.round((times.current[i] ?? 0) / 1000),
          })),
        }),
      });
      const json = await res.json();
      if (res.status === 409) {
        setError("This attempt was already submitted.");
        router.refresh();
        return;
      }
      if (!res.ok) throw new Error(json.error || "Could not submit");
      setResult(json.data);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not submit");
    } finally {
      setBusy(false);
    }
  }

  const card = "bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6";
  const errorBox = error && (
    <p role="alert" className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-4 py-3">
      {error}
    </p>
  );

  if (result) {
    return (
      <div className={card} aria-live="polite">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Submitted 🎉</h2>
        {result.autoGraded ? (
          <p className="text-lg text-gray-700 dark:text-gray-300">
            Score: <strong>{result.score} / {result.maxScore}</strong>
            {result.percentageScore !== null && ` (${Math.round(result.percentageScore)}%)`}
          </p>
        ) : (
          <p className="text-lg text-gray-700 dark:text-gray-300">Your answers are awaiting tutor marking.</p>
        )}
        <Link href={backTo?.href ?? "/dashboard/student/homework"} className="inline-block mt-6 text-blue-600 dark:text-blue-400 hover:underline">
          ← Back to {backTo?.label ?? "homework"}
        </Link>
      </div>
    );
  }

  if (!attemptId) {
    return (
      <div className={card}>
        {errorBox}
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">{exercise.lessonTitle}</p>
        {exercise.instructions && <p className="text-gray-700 dark:text-gray-300 mb-4">{exercise.instructions}</p>}
        <ul className="text-gray-600 dark:text-gray-400 mb-6 space-y-1">
          <li>{exercise.questions.length} question(s) · {exercise.maxScore} marks</li>
          {exercise.timeLimit && <li>Suggested time: {exercise.timeLimit} minutes</li>}
        </ul>
        {lastResult && (
          <p className="mb-6 text-gray-700 dark:text-gray-300">
            Last attempt:{" "}
            {lastResult.score !== null ? `${lastResult.score} / ${lastResult.maxScore}` : lastResult.status.replace(/_/g, " ").toLowerCase()}
          </p>
        )}
        <button
          onClick={start}
          disabled={busy}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-medium"
        >
          {busy ? "Starting…" : lastResult ? "Try again" : "Start"}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {errorBox}
      {exercise.questions.map((q, i) => {
        const id = `q-${i}`;
        const a = answers[i] ?? {};
        return (
          <fieldset key={i} className={card} onFocus={() => focusQuestion(i)}>
            <legend className="sr-only">Question {i + 1}</legend>
            <p id={`${id}-label`} className="font-medium text-gray-900 dark:text-white mb-3">
              {i + 1}. {q.question}
            </p>
            {exercise.exerciseType === "MULTIPLE_CHOICE" && Array.isArray(q.options) ? (
              <div role="radiogroup" aria-labelledby={`${id}-label`} className="space-y-2">
                {q.options.map((opt, o) => (
                  <label key={o} className="flex items-center gap-3 cursor-pointer text-gray-700 dark:text-gray-300">
                    <input
                      type="radio"
                      name={id}
                      checked={a.selectedOption === o}
                      onChange={() => setAnswer(i, { selectedOption: o })}
                    />
                    {opt}
                  </label>
                ))}
              </div>
            ) : exercise.exerciseType === "FILL_IN_BLANK" ||
              exercise.exerciseType === "SHORT_ANSWER" ||
              exercise.exerciseType === "NUMERICAL" ? (
              <input
                aria-labelledby={`${id}-label`}
                className={inputClass}
                inputMode={exercise.exerciseType === "NUMERICAL" ? "decimal" : undefined}
                placeholder={exercise.exerciseType === "NUMERICAL" ? "e.g. 0.75 or 3/4" : undefined}
                value={a.answer ?? ""}
                onChange={(e) => setAnswer(i, { answer: e.target.value })}
              />
            ) : (
              // LONG_ANSWER, MATCHING, WORKSHEET and anything unknown: free text for the tutor to mark.
              <>
                {exercise.exerciseType === "WORKSHEET" && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                    Complete this on paper and hand it to your tutor. Add any notes below.
                  </p>
                )}
                <textarea
                  aria-labelledby={`${id}-label`}
                  rows={exercise.exerciseType === "LONG_ANSWER" ? 8 : 4}
                  className={inputClass}
                  value={a.answer ?? ""}
                  onChange={(e) => setAnswer(i, { answer: e.target.value })}
                />
              </>
            )}
          </fieldset>
        );
      })}
      <button
        type="submit"
        disabled={busy}
        className="px-6 py-3 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-lg font-medium"
      >
        {busy ? "Submitting…" : "Submit answers"}
      </button>
    </form>
  );
}

"use client";
// @featuretrace:marketing-site — WEB-5: Try a question on the home page: pick a subject and a school year, answer one real Quick Check item.
// Layer: frontend
// Data flow: SAMPLE_QUESTIONS (props, no answer key) → answer → checkTryQuestion (server action) → right/hint shown in an aria-live region (global)
// Related: lib/marketing/sample-questions.ts, components/marketing/try-question-action.ts, components/marketing/HomeContent.tsx
// Tests: tests/api/sample-questions.test.ts, tests/api/marketing-pages.test.ts
import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { inputClass } from "@/components/templates";
import type { SampleQuestion } from "@/lib/marketing/sample-questions";
import { checkTryQuestion } from "./try-question-action";
import { pillPrimary, textLink } from "./MarketingShell";

const SUBJECTS = [
  ["MATHEMATICS", "Maths"],
  ["ENGLISH", "English"],
] as const;

export function TryAQuestion({ questions }: { questions: SampleQuestion[] }) {
  const [subject, setSubject] = useState<string>("MATHEMATICS");
  const [year, setYear] = useState(3);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<{ correct: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  const q = questions.find((x) => x.subject === subject && x.year === year) ?? questions[0];

  const reset = () => {
    setAnswer("");
    setResult(null);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!answer.trim()) return;
    start(async () => setResult(await checkTryQuestion(q.subject, q.year, answer)));
  };

  return (
    <div className="grid gap-6 rounded-card border border-line bg-white p-5 sm:p-8 dark:border-gray-700 dark:bg-gray-800">
      <div className="flex flex-wrap items-end gap-4">
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-[13px] font-medium text-ink-2 dark:text-gray-200">Subject</legend>
          <div className="flex gap-2">
            {SUBJECTS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={subject === value}
                onClick={() => {
                  setSubject(value);
                  reset();
                }}
                className="min-h-11 rounded-full border border-line px-4 text-[15px] font-medium text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white dark:border-gray-600 dark:text-white dark:aria-pressed:bg-white dark:aria-pressed:text-ink"
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="try-year" className="text-[13px] font-medium text-ink-2 dark:text-gray-200">School year</label>
          <select
            id="try-year"
            value={year}
            onChange={(e) => {
              setYear(Number(e.target.value));
              reset();
            }}
            className={`${inputClass} w-auto`}
          >
            {questions.filter((x) => x.subject === subject).map((x) => (
              <option key={x.year} value={x.year}>{x.label}</option>
            ))}
          </select>
        </div>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4" aria-labelledby="try-question">
        <p className="text-[13px] text-ink-2 dark:text-gray-300">Quick Check: {q.stepTitle}</p>
        <p id="try-question" className="whitespace-pre-line font-read text-xl leading-relaxed text-ink dark:text-white">{q.question}</p>
        {q.options ? (
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="sr-only">Choose an answer</legend>
            {q.options.map((o, i) => (
              <label key={o} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[12px] border border-line px-4 font-read text-lg text-ink has-[:checked]:border-ink has-[:checked]:bg-subtle dark:border-gray-600 dark:text-white dark:has-[:checked]:bg-gray-700">
                <input type="radio" name="try-answer" value={i} checked={answer === String(i)} onChange={() => setAnswer(String(i))} className="h-4 w-4 accent-ink" />
                {o}
              </label>
            ))}
          </fieldset>
        ) : (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="try-answer" className="text-[13px] font-medium text-ink-2 dark:text-gray-200">Your answer</label>
            <input id="try-answer" inputMode="decimal" autoComplete="off" value={answer} onChange={(e) => setAnswer(e.target.value)} className={`${inputClass} max-w-[200px] font-read text-lg`} />
          </div>
        )}
        <div>
          <button type="submit" disabled={pending || !answer.trim()} className={`${pillPrimary} disabled:opacity-60`}>
            {pending ? "Checking…" : "Check my answer"}
          </button>
        </div>
        <div aria-live="polite" className="empty:hidden">
          {result && (
            <div className={`rounded-[12px] border-l-4 p-4 ${result.correct ? "border-need-ok bg-[#E9F5EE] dark:bg-gray-900" : "border-[#E2C35E] bg-[#FCF5DD] dark:bg-gray-900"}`}>
              <p className="font-semibold text-ink dark:text-white">{result.correct ? "That's right!" : "Not quite. Here is a hint:"}</p>
              <p className="mt-1 font-read text-ink dark:text-gray-100">{result.message}</p>
              {result.correct && (
                <p className="mt-3 text-[15px] text-ink-2 dark:text-gray-300">
                  Every lesson works like this, at your child&apos;s level. <Link href="/contact#book" className={textLink}>Book a demo</Link>
                </p>
              )}
            </div>
          )}
        </div>
      </form>
    </div>
  );
}

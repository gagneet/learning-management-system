"use client";
// @featuretrace:skill-map — Starting Point Check on screen: the student answers, the server marks, the tutor may place from the result.
// Layer: frontend
// Data flow: questions (no key) → answers → POST /api/v1/skill-checks → score, steps to teach first, start year → optional second POST with place (centre-scoped)
// Related: app/api/v1/skill-checks/route.ts
//          app/dashboard/tutor/students/[studentId]/checks/page.tsx
// Tests: tests/api/skill-checks.test.ts
import Link from "next/link";
import { useState } from "react";
import { inputClass, primaryButton, secondaryButton } from "@/components/templates";
import { Card } from "@/components/ui/Card";
import { yearLabel } from "@/lib/curriculum/terms";

interface Question { id: string; text: string; options: string[] | null; passage: string | null }
interface Result {
  id: string; score: number; total: number; percent: number; gaps: string[]; recommendation: string | null;
  startYear: number; placed: boolean; placedYear: number | null; alreadyPlaced: boolean;
}

const ADVICE: Record<string, string> = {
  START_BELOW: "Under 40%: start on the year below.",
  START_HERE: "Start on this year.",
  TRY_ABOVE: "85% or more: give the paper for the year above before deciding.",
};

export function StartingPointForm({ studentId, back, paper, questions }: {
  studentId: string;
  back: string;
  paper: { subject: string; year: number; form: "A" | "B"; code: string };
  questions: Question[];
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const answered = questions.filter((q) => (answers[q.id] ?? "").trim() !== "").length;

  async function send(place: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/skill-checks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, kind: "STARTING_POINT", subject: paper.subject, year: paper.year, form: paper.form, answers, place }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save this check");
      setResult(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save this check");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <Card className="p-5" >
        <div role="status">
          <p className="font-mono text-xs text-ink-3 dark:text-gray-400">{paper.code}</p>
          <h2 className="mt-1 text-lg font-semibold text-ink dark:text-white">{result.score} of {result.total} ({result.percent}%)</h2>
          <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">{result.recommendation ? ADVICE[result.recommendation] : ""}</p>
          {result.gaps.length > 0 && (
            <p className="mt-2 text-sm text-ink dark:text-gray-100">Teach first: <span className="font-mono text-xs">{result.gaps.join(", ")}</span></p>
          )}
          {result.placed && <p className="mt-3 text-sm font-medium text-ink dark:text-white">Placed at {yearLabel(result.placedYear ?? result.startYear)}. The result is on the student&apos;s record.</p>}
          {result.alreadyPlaced && <p className="mt-3 text-sm text-ink dark:text-gray-100">This student already has a level in this subject, so it was left as it is. The result is saved.</p>}
          {!result.placed && !result.alreadyPlaced && <p className="mt-3 text-sm text-ink-2 dark:text-gray-300">The result is saved. No level has been set from it.</p>}
        </div>
        <p className="mt-4 flex flex-wrap gap-2">
          <Link href={back} className={secondaryButton}>Back to checks</Link>
        </p>
      </Card>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void send(false);
      }}
    >
      <ol className="space-y-4">
        {questions.map((q, n) => (
          <li key={q.id}>
            <Card className="p-5">
              {q.passage && <p className="mb-3 rounded-card border border-line p-3 font-read text-base text-ink dark:border-gray-600 dark:text-gray-100">{q.passage}</p>}
              {q.options ? (
                <fieldset>
                  <legend className="font-read text-base text-ink dark:text-white">{n + 1}. {q.text}</legend>
                  <div className="mt-2 flex flex-col gap-1">
                    {q.options.map((o) => (
                      <label key={o} className="flex min-h-[44px] items-center gap-3 rounded-card px-2 text-base text-ink hover:bg-black/5 dark:text-gray-100 dark:hover:bg-white/10">
                        <input type="radio" name={q.id} value={o} checked={answers[q.id] === o} onChange={() => setAnswers((a) => ({ ...a, [q.id]: o }))} className="h-5 w-5" />
                        {o}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <label className="block font-read text-base text-ink dark:text-white">
                  {n + 1}. {q.text}
                  <input type="text" inputMode="text" autoComplete="off" value={answers[q.id] ?? ""} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))} className={`${inputClass} mt-2 max-w-[14rem]`} />
                </label>
              )}
            </Card>
          </li>
        ))}
      </ol>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      <p className="text-sm text-ink-2 dark:text-gray-300">{answered} of {questions.length} answered. A question left blank is marked as not right.</p>
      <p className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className={primaryButton}>{busy ? "Saving…" : "Save and mark"}</button>
        <button type="button" disabled={busy} onClick={() => void send(true)} className={secondaryButton}>Save, mark and set the level</button>
        <Link href={back} className={secondaryButton}>Cancel</Link>
      </p>
    </form>
  );
}

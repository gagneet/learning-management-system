"use client";
// @featuretrace:level-test-edit — Add or edit a Level Test: super admin for the platform test, centre leaders for their centre's copy.
// Layer: frontend
// Data flow: level page → Add (POST /api/v1/promotion-tests) or Edit (PATCH /api/v1/promotion-tests/[id]) → the test, or the centre's new copy (centre-scoped)
// Related: app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx
//          app/api/v1/promotion-tests/route.ts
//          app/api/v1/promotion-tests/[id]/route.ts
// Tests: tests/api/level-test-edit.test.ts
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Banner, FormMessage } from "@/components/ui/Banner";
import { TERMS } from "@/lib/curriculum/terms";
import { MAX_TIME_LIMIT } from "@/lib/academic/level-test-edit";

/** A question as stored: the fields edited here, plus any others (step code, curriculum code) kept as they are. */
export type TestQuestion = {
  id: string;
  text: string;
  type?: string;
  options?: string[];
  correctAnswer?: string | number | null;
  marks?: number;
  [field: string]: unknown;
};

export type EditableTest = {
  id: string;
  title: string;
  description: string | null;
  passingScore: number;
  excellenceScore: number;
  timeLimit: number;
  isAutoGraded: boolean;
  isActive: boolean;
  centreOwned: boolean;
  questions: TestQuestion[];
};

type Saved = EditableTest & { subject: string; createdAt: string; totalMarks: number };

/** A blank test for the Add form: one question to start, the schema's default marks and time. */
export const NEW_TEST: EditableTest = {
  id: "new", title: "", description: null, passingScore: 70, excellenceScore: 90, timeLimit: 60, isAutoGraded: false,
  isActive: true, centreOwned: false, questions: [{ id: "q1", text: "", type: "NUMERICAL", correctAnswer: "", marks: 1 }],
};

const TYPES: Record<string, string> = { MULTIPLE_CHOICE: "Multiple choice", NUMERICAL: "Number", SHORT_ANSWER: "Written (marked by hand)" };
const input =
  "w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";
const label = "block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1";

/**
 * The question as it will be saved: options only on multiple choice, blank answers as null, and no hint or worked
 * answer (an old test may carry one; the server refuses them because students read the test).
 */
function cleaned(q: TestQuestion): TestQuestion {
  const { options, hint: _h, hints: _hs, explanation: _e, ...rest } = q;
  const answer = typeof q.correctAnswer === "string" ? q.correctAnswer.trim() : q.correctAnswer;
  return {
    ...rest,
    text: q.text.trim(),
    correctAnswer: answer === "" || answer === undefined ? null : answer,
    marks: q.marks ?? 1,
    ...(q.type === "MULTIPLE_CHOICE" && { options: (options ?? []).map((o) => o.trim()).filter(Boolean) }),
  };
}

export function LevelTestEditForm({
  test, isSuperAdmin, create, onSaved, onClose,
}: {
  test: EditableTest;
  isSuperAdmin: boolean;
  /** Set to add a new test to this level (POST) instead of editing `test` (PATCH); `subjects` are the ones offered. */
  create?: { levelId: string; subjects: readonly string[] };
  onSaved: (saved: Saved, replacedId: string) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    title: test.title,
    description: test.description ?? "",
    passingScore: String(test.passingScore),
    excellenceScore: String(test.excellenceScore),
    timeLimit: String(test.timeLimit),
    isAutoGraded: test.isAutoGraded,
    isActive: test.isActive,
  });
  const [subject, setSubject] = useState(create?.subjects[0] ?? "");
  const [questions, setQuestions] = useState<TestQuestion[]>(test.questions);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const copying = !create && !isSuperAdmin && !test.centreOwned;
  const totalMarks = questions.reduce((sum, q) => sum + (q.marks ?? 1), 0);

  const setQ = (i: number, change: Partial<TestQuestion>) =>
    setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ...change } : q)));
  const addQuestion = () =>
    setQuestions((qs) => {
      const next = Math.max(0, ...qs.map((q) => Number(/^q(\d+)$/.exec(q.id)?.[1] ?? 0))) + 1;
      return [...qs, { id: `q${next}`, text: "", type: "NUMERICAL", correctAnswer: "", marks: 1 }];
    });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(create ? "/api/v1/promotion-tests" : `/api/v1/promotion-tests/${test.id}`, {
        method: create ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(create && { assessmentAgeId: create.levelId, subject }),
          title: form.title,
          description: form.description.trim() || null,
          passingScore: Number(form.passingScore),
          excellenceScore: Number(form.excellenceScore),
          timeLimit: Number(form.timeLimit),
          isAutoGraded: form.isAutoGraded,
          ...(!copying && { isActive: form.isActive }),
          questions: questions.map(cleaned),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? `The ${TERMS.levelTest} wasn't saved. Try again.`);
      const d = body.data;
      onSaved(
        {
          id: d.id, title: d.title, description: d.description ?? null, passingScore: d.passingScore,
          excellenceScore: d.excellenceScore, timeLimit: d.timeLimit, isAutoGraded: d.isAutoGraded, isActive: d.isActive,
          centreOwned: d.centreId !== null, questions: d.questions, totalMarks: d.totalMarks,
          subject: d.subject, createdAt: d.createdAt,
        },
        test.id,
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : `The ${TERMS.levelTest} wasn't saved. Try again.`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-4 border-t border-gray-200 dark:border-gray-700 pt-4 space-y-4" aria-label={create ? `New ${TERMS.levelTest}` : `Edit ${TERMS.levelTest}`}>
      {copying && (
        <Banner tone="info">
          This is the platform {TERMS.levelTest}. Saving makes your centre&apos;s own copy, which your centre uses from then on.
          The platform test stays as it is.
        </Banner>
      )}
      {create ? (
        <p className="text-xs text-ink-2 dark:text-gray-300">
          {isSuperAdmin
            ? `This is a platform ${TERMS.levelTest}: every centre uses it unless the centre has its own.`
            : `This ${TERMS.levelTest} is your centre's own. Your centre uses it instead of the platform's.`}
        </p>
      ) : (
      <p className="text-xs text-ink-2 dark:text-gray-300">
        Attempts already recorded keep their answers, score and result. You can&apos;t change the questions or marks while an
        attempt is waiting to be marked.
      </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {create && (
          <div className="sm:col-span-2">
            <label htmlFor={`lt-subject-${test.id}`} className={label}>Subject</label>
            <select id={`lt-subject-${test.id}`} required value={subject} onChange={(e) => setSubject(e.target.value)} className={input}>
              {create.subjects.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
            </select>
          </div>
        )}
        <div className="sm:col-span-2">
          <label htmlFor={`lt-title-${test.id}`} className={label}>Title</label>
          <input id={`lt-title-${test.id}`} required maxLength={200} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className={input} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`lt-desc-${test.id}`} className={label}>Description</label>
          <textarea id={`lt-desc-${test.id}`} rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={input} />
        </div>
        <div>
          <label htmlFor={`lt-pass-${test.id}`} className={label}>Pass mark (%)</label>
          <input id={`lt-pass-${test.id}`} type="number" required min={1} max={100} step={1} value={form.passingScore} onChange={(e) => setForm((f) => ({ ...f, passingScore: e.target.value }))} className={input} />
        </div>
        <div>
          <label htmlFor={`lt-exc-${test.id}`} className={label}>Excellence mark (%)</label>
          <input id={`lt-exc-${test.id}`} type="number" required min={1} max={100} step={1} value={form.excellenceScore} onChange={(e) => setForm((f) => ({ ...f, excellenceScore: e.target.value }))} className={input} />
        </div>
        <div>
          <label htmlFor={`lt-time-${test.id}`} className={label}>Time limit (minutes)</label>
          <input id={`lt-time-${test.id}`} type="number" required min={1} max={MAX_TIME_LIMIT} step={1} value={form.timeLimit} onChange={(e) => setForm((f) => ({ ...f, timeLimit: e.target.value }))} className={input} />
        </div>
        <div className="flex flex-col justify-end gap-2 text-sm text-gray-700 dark:text-gray-300">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={form.isAutoGraded} onChange={(e) => setForm((f) => ({ ...f, isAutoGraded: e.target.checked }))} />
            Marked automatically
          </label>
          {!copying && (
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
              Active
            </label>
          )}
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-gray-900 dark:text-white">
          Questions ({questions.length}, {totalMarks} mark{totalMarks === 1 ? "" : "s"})
        </legend>
        {questions.map((q, i) => (
          <div key={q.id} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-2 dark:text-gray-300">Question {i + 1}</span>
              <button type="button" onClick={() => setQuestions((qs) => qs.filter((_, j) => j !== i))} disabled={questions.length === 1}
                className="inline-flex items-center gap-1 text-xs text-red-700 dark:text-red-300 disabled:opacity-40" aria-label={`Remove question ${i + 1}`}>
                <Trash2 className="w-3.5 h-3.5" aria-hidden /> Remove
              </button>
            </div>
            <div>
              <label htmlFor={`lt-q-${test.id}-${i}`} className={label}>Question</label>
              <textarea id={`lt-q-${test.id}-${i}`} required rows={2} value={q.text} onChange={(e) => setQ(i, { text: e.target.value })} className={input} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label htmlFor={`lt-qt-${test.id}-${i}`} className={label}>Type</label>
                <select id={`lt-qt-${test.id}-${i}`} value={q.type ?? "SHORT_ANSWER"} onChange={(e) => setQ(i, { type: e.target.value, options: e.target.value === "MULTIPLE_CHOICE" ? (q.options ?? ["", ""]) : undefined })} className={input}>
                  {Object.entries(TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor={`lt-qa-${test.id}-${i}`} className={label}>Answer</label>
                <input id={`lt-qa-${test.id}-${i}`} value={q.correctAnswer == null ? "" : String(q.correctAnswer)} onChange={(e) => setQ(i, { correctAnswer: e.target.value })} className={input}
                  placeholder={q.type === "SHORT_ANSWER" ? "Leave blank to mark by hand" : undefined} />
              </div>
              <div>
                <label htmlFor={`lt-qm-${test.id}-${i}`} className={label}>Marks</label>
                <input id={`lt-qm-${test.id}-${i}`} type="number" required min={1} max={100} step={1} value={q.marks ?? 1} onChange={(e) => setQ(i, { marks: Number(e.target.value) })} className={input} />
              </div>
            </div>
            {q.type === "MULTIPLE_CHOICE" && (
              <div>
                <label htmlFor={`lt-qo-${test.id}-${i}`} className={label}>Options (one per line; the answer must match one exactly)</label>
                <textarea id={`lt-qo-${test.id}-${i}`} rows={3} value={(q.options ?? []).join("\n")} onChange={(e) => setQ(i, { options: e.target.value.split("\n") })} className={input} />
              </div>
            )}
          </div>
        ))}
        <button type="button" onClick={addQuestion} className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 dark:text-blue-300">
          <Plus className="w-4 h-4" aria-hidden /> Add question
        </button>
      </fieldset>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={saving} className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg">
          {saving ? "Saving..." : create ? `Add ${TERMS.levelTest}` : copying ? "Save as my centre's copy" : `Save ${TERMS.levelTest}`}
        </button>
        <button type="button" onClick={onClose} className="px-5 py-2 text-sm font-medium text-gray-600 dark:text-gray-400">Cancel</button>
        {error && <FormMessage tone="error">{error}</FormMessage>}
      </div>
    </form>
  );
}

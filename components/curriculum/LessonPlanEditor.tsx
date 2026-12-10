"use client";
// @featuretrace:lesson-plans — LP-5: the form over a LessonPlan (lists as add/remove rows); the server validates with parseLessonPlan and its field errors show here.
// Layer: frontend
// Data flow: LessonPlan + title + Quick Check wording → PUT/POST `action` → { errors } shown at each field (centre-scoped)
// Related: lib/curriculum/centre-lessons.ts
//          app/api/v1/lessons/[lessonId]/plan/route.ts
//          app/admin/assessments/[levelId]/lessons/[lessonId]/page.tsx
// Tests: tests/api/centre-lessons.test.ts, tests/api/lesson-plan-editor.test.ts
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Activity, LessonPlan, PracticeItem, WorkedExample } from "@/lib/curriculum/lesson-plan";
import { TERMS } from "@/lib/curriculum/terms";
import { Banner, FormMessage } from "@/components/ui/Banner";

/** The errors about one field: its own path, or anything inside it ("guided" → "guided.steps[0] is required"). */
export function errorsAt(errors: string[], path: string): string[] {
  return errors.filter((e) => e.startsWith(path) && /^[ .[]/.test(e.slice(path.length)));
}

const INPUT = "w-full rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-ink dark:border-gray-600 dark:bg-gray-800 dark:text-white";
const SMALL_BUTTON = "rounded-lg border border-line px-2 py-1 text-xs font-medium text-ink-2 hover:bg-paper dark:border-gray-600 dark:text-gray-300";
const MINUTE_LABELS = { warmUp: "Warm-up", teach: "Teach", guided: "Guided", independent: "On their own", check: TERMS.quickCheck } as const;

function Errors({ errors, path }: { errors: string[]; path: string }) {
  const mine = errorsAt(errors, path);
  return mine.length ? <FormMessage size="xs">{mine.join(". ")}</FormMessage> : null;
}

function Field({ label, errors, path, children }: { label: string; errors: string[]; path: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-ink dark:text-white">{label}</span>
      {children}
      <Errors errors={errors} path={path} />
    </label>
  );
}

/** A list of rows with Add and Remove. */
function Rows<T>({ label, items, make, render, onChange, min = 0, errors, path }: {
  label: string;
  items: T[];
  make: () => T;
  render: (item: T, set: (next: T) => void, i: number) => ReactNode;
  onChange: (next: T[]) => void;
  min?: number;
  errors: string[];
  path: string;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium text-ink dark:text-white">{label}</legend>
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="flex-1">{render(item, (next) => onChange(items.map((x, j) => (j === i ? next : x))), i)}</div>
          <button type="button" className={SMALL_BUTTON} disabled={items.length <= min} onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Remove ${label.toLowerCase()} ${i + 1}`}>
            Remove
          </button>
        </div>
      ))}
      <div><button type="button" className={SMALL_BUTTON} onClick={() => onChange([...items, make()])}>Add</button></div>
      <Errors errors={errors} path={path} />
    </fieldset>
  );
}

function TextRows({ label, items, onChange, errors, path, min = 0 }: { label: string; items: string[]; onChange: (next: string[]) => void; errors: string[]; path: string; min?: number }) {
  return (
    <Rows label={label} items={items} make={() => ""} onChange={onChange} min={min} errors={errors} path={path}
      render={(v, set, i) => <input className={INPUT} value={v} aria-label={`${label} ${i + 1}`} onChange={(e) => set(e.target.value)} />} />
  );
}

function ItemRows({ items, onChange, errors, path }: { items: PracticeItem[]; onChange: (next: PracticeItem[]) => void; errors: string[]; path: string }) {
  return (
    <Rows label="Questions" items={items} make={() => ({ prompt: "", answer: "" })} onChange={onChange} errors={errors} path={path}
      render={(it, set, i) => (
        <div className="grid gap-2 sm:grid-cols-2">
          <input className={INPUT} value={it.prompt} placeholder="Question" aria-label={`Question ${i + 1}`} onChange={(e) => set({ ...it, prompt: e.target.value })} />
          <input className={INPUT} value={it.answer} placeholder="Answer (tutor only)" aria-label={`Answer ${i + 1}`} onChange={(e) => set({ ...it, answer: e.target.value })} />
        </div>
      )} />
  );
}

function ActivityFields({ label, value, onChange, errors, path }: { label: string; value: Activity; onChange: (next: Activity) => void; errors: string[]; path: string }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-line p-4 dark:border-gray-700">
      <h3 className="text-sm font-semibold text-ink dark:text-white">{label}</h3>
      <Field label="Title" errors={errors} path={`${path}.title`}>
        <input className={INPUT} value={value.title} onChange={(e) => onChange({ ...value, title: e.target.value })} />
      </Field>
      <TextRows label="Steps" items={value.steps} min={1} onChange={(steps) => onChange({ ...value, steps })} errors={errors} path={`${path}.steps`} />
      <ItemRows items={value.items ?? []} onChange={(items) => onChange({ ...value, items: items.length ? items : undefined })} errors={errors} path={`${path}.items`} />
    </section>
  );
}

export interface LessonPlanEditorProps {
  /** Where the form is sent: { title, plan, quickCheck? }. A 400 answer's `errors` are shown at their fields. */
  action: string;
  method: "PUT" | "POST";
  submitLabel: string;
  doneMessage: string;
  title: string;
  plan: LessonPlan;
  /** The Quick Check's questions as they read now; null = no Quick Check to reword. */
  quickCheck: string[] | null;
  /** Extra fields sent with the form (for example the subject and number of a new lesson). */
  extra?: Record<string, string | number>;
  /** After a save that created a lesson, open `${openAfter}/${its id}`. */
  openAfter?: string;
  /** Shows a note box (sent as `note`), for example "Why this change?" on a tutor's suggestion. */
  noteLabel?: string;
}

export default function LessonPlanEditor(props: LessonPlanEditorProps) {
  const router = useRouter();
  const [title, setTitle] = useState(props.title);
  const [plan, setPlan] = useState<LessonPlan>(props.plan);
  const [quickCheck, setQuickCheck] = useState<string[] | null>(props.quickCheck);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState<{ tone: "error" | "done"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof LessonPlan>(key: K, value: LessonPlan[K]) => setPlan((p) => ({ ...p, [key]: value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const sent: LessonPlan = { ...plan, ...(plan.support?.trim() ? {} : { support: undefined }) };
    const res = await fetch(props.action, {
      method: props.method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, plan: sent, ...(quickCheck && { quickCheck }), ...(props.noteLabel && { note }), ...props.extra }),
    }).catch(() => null);
    setSaving(false);
    const body: { error?: string; errors?: string[]; data?: { id?: string } } = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok) {
      setErrors(body.errors ?? []);
      setMessage({ tone: "error", text: body.error ?? "Couldn't save. Try again." });
      return;
    }
    setErrors([]);
    setMessage({ tone: "done", text: props.doneMessage });
    if (props.openAfter && body.data?.id) router.push(`${props.openAfter}/${body.data.id}`);
    else router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      {errors.length > 0 && (
        <Banner tone="danger" title="Fix these and save again:">
          <ul className="mt-1 list-disc pl-5">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </Banner>
      )}
      <Field label="Lesson title" errors={errors} path="title">
        <input className={INPUT} value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Objective (in the student's words: “I can …”)" errors={errors} path="objective">
        <input className={INPUT} value={plan.objective} onChange={(e) => set("objective", e.target.value)} />
      </Field>
      <TextRows label="Success criteria" items={plan.successCriteria} min={1} onChange={(v) => set("successCriteria", v)} errors={errors} path="successCriteria" />
      <Rows label="Vocabulary" items={plan.vocabulary} make={() => ({ word: "", meaning: "" })} onChange={(v) => set("vocabulary", v)} errors={errors} path="vocabulary"
        render={(w, setW, i) => (
          <div className="grid gap-2 sm:grid-cols-[1fr_2fr]">
            <input className={INPUT} value={w.word} placeholder="Word" aria-label={`Word ${i + 1}`} onChange={(e) => setW({ ...w, word: e.target.value })} />
            <input className={INPUT} value={w.meaning} placeholder="Meaning" aria-label={`Meaning ${i + 1}`} onChange={(e) => setW({ ...w, meaning: e.target.value })} />
          </div>
        )} />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-ink dark:text-white">Minutes</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {(Object.keys(MINUTE_LABELS) as (keyof typeof MINUTE_LABELS)[]).map((k) => (
            <label key={k} className="flex flex-col gap-1 text-xs text-ink-2 dark:text-gray-300">
              {MINUTE_LABELS[k]}
              <input type="number" min={0} className={INPUT} value={plan.minutes[k]} onChange={(e) => set("minutes", { ...plan.minutes, [k]: Number(e.target.value) })} />
            </label>
          ))}
        </div>
        <Errors errors={errors} path="minutes" />
      </fieldset>

      <ActivityFields label="Warm-up" value={plan.warmUp} onChange={(v) => set("warmUp", v)} errors={errors} path="warmUp" />

      <section className="flex flex-col gap-3 rounded-card border border-line p-4 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-ink dark:text-white">Teach</h3>
        <Field label="Explanation" errors={errors} path="teach.explain">
          <textarea rows={4} className={INPUT} value={plan.teach.explain} onChange={(e) => set("teach", { ...plan.teach, explain: e.target.value })} />
        </Field>
        <Rows<WorkedExample> label="Worked examples" items={plan.teach.workedExamples} min={1} make={() => ({ problem: "", steps: [""], answer: "" })}
          onChange={(v) => set("teach", { ...plan.teach, workedExamples: v })} errors={errors} path="teach.workedExamples"
          render={(w, setW, i) => (
            <div className="flex flex-col gap-2 rounded-lg bg-paper p-3 dark:bg-gray-900">
              <input className={INPUT} value={w.problem} placeholder="Problem" aria-label={`Worked example ${i + 1} problem`} onChange={(e) => setW({ ...w, problem: e.target.value })} />
              <TextRows label="Thinking steps" items={w.steps} min={1} onChange={(steps) => setW({ ...w, steps })} errors={errors} path={`teach.workedExamples[${i}].steps`} />
              <input className={INPUT} value={w.answer} placeholder="Answer" aria-label={`Worked example ${i + 1} answer`} onChange={(e) => setW({ ...w, answer: e.target.value })} />
            </div>
          )} />
      </section>

      <ActivityFields label="Guided (we do)" value={plan.guided} onChange={(v) => set("guided", v)} errors={errors} path="guided" />
      <ActivityFields label="On their own (you do)" value={plan.independent} onChange={(v) => set("independent", v)} errors={errors} path="independent" />
      {plan.fastFinisher ? (
        <div className="flex flex-col gap-2">
          <ActivityFields label="Fast finisher" value={plan.fastFinisher} onChange={(v) => set("fastFinisher", v)} errors={errors} path="fastFinisher" />
          <div><button type="button" className={SMALL_BUTTON} onClick={() => set("fastFinisher", undefined)}>Remove the fast finisher</button></div>
        </div>
      ) : (
        <div><button type="button" className={SMALL_BUTTON} onClick={() => set("fastFinisher", { title: "", steps: [""] })}>Add a fast finisher</button></div>
      )}

      <Field label="Support (tutor only: what to do for a student who is stuck)" errors={errors} path="support">
        <textarea rows={2} className={INPUT} value={plan.support ?? ""} onChange={(e) => set("support", e.target.value)} />
      </Field>
      <TextRows label="Resources" items={plan.resources} onChange={(v) => set("resources", v)} errors={errors} path="resources" />

      {quickCheck && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-ink dark:text-white">{TERMS.quickCheck} wording</legend>
          <p className="text-xs text-ink-2 dark:text-gray-300">Change how each question reads. The answers stay as they are.</p>
          {quickCheck.map((q, i) => (
            <textarea key={i} rows={2} className={INPUT} value={q} aria-label={`${TERMS.quickCheck} question ${i + 1}`}
              onChange={(e) => setQuickCheck(quickCheck.map((x, j) => (j === i ? e.target.value : x)))} />
          ))}
          <Errors errors={errors} path="quickCheck" />
        </fieldset>
      )}

      {props.noteLabel && (
        <Field label={props.noteLabel} errors={errors} path="note">
          <textarea rows={3} className={INPUT} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      )}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={saving} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 dark:bg-white dark:text-ink">
          {saving ? "Saving…" : props.submitLabel}
        </button>
        <FormMessage tone={message?.tone}>{message?.text}</FormMessage>
      </div>
    </form>
  );
}

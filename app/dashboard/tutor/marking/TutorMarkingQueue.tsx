"use client";
// @featuretrace:tutor-marking — The tutor's marking queue on template D: oldest first | the work | score (rubric optional), feedback, save & next.
// Layer: frontend
// Data flow: rows (server) → select → lesson: POST /api/v1/student-placements/[id]/lesson-completions · homework: PATCH /api/v1/homework/[id]
//            · paper: PATCH /api/academic/paper-work/[id] → router.refresh() and the next item (or back to the queue from /homework/[id]);
//            opening an item claims it (WF-11: POST /api/v1/marking-queue/claim); one held by someone else is read-only
// Related: app/dashboard/tutor/marking/page.tsx
//          app/dashboard/tutor/homework/[id]/page.tsx
//          lib/marking/tutor-queue.ts
//          app/dashboard/assessor/AssessorQueue.tsx (the designed instance)
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { BookOpen, ChevronDown, ClipboardList, FileText, Info, Loader2, ScanLine, type LucideIcon } from "lucide-react";
import { QueueLayout, queueRowClass } from "@/components/templates";
import { inputClass } from "@/components/templates/FormPage";
import AttemptReview from "@/components/exercises/AttemptReview";
import { ageLabel, isPastSla } from "@/lib/marking/queue";
import { rubricFor } from "@/lib/marking/rubrics";
import { beingMarkedBy, OWNER_LABEL } from "@/lib/marking/ownership";
import { autoScoreOf, KIND_LABEL, rowKey, rubricToScore, suggestedScore, type TutorMarkKind, type TutorMarkRow } from "@/lib/marking/tutor-queue";
import { FormMessage } from "@/components/ui/Banner";

const KIND_ICON: Record<TutorMarkKind, LucideIcon> = { lesson: BookOpen, paper: FileText, homework: ClipboardList };
const PROMPTS = [
  { label: "What went well", text: "What went well: " },
  { label: "Next step", text: "Next step: " },
  { label: "Strategy to try", text: "A strategy to try: " },
];
const h3 = "font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400";

export interface FilterLink {
  key: "all" | TutorMarkKind;
  label: string;
  count: number;
  href: string;
}

export default function TutorMarkingQueue({
  header, footer, filters, current, rows, initialKey, afterMark = "next", emptyText, timeZone, canSendToAssessor = false,
}: {
  header: ReactNode;
  footer?: ReactNode;
  filters: FilterLink[];
  current: "all" | TutorMarkKind;
  rows: TutorMarkRow[];
  initialKey?: string | null;
  /** "next": stay and select the next item (the queue). "queue": go back to the marking queue (the homework page). */
  afterMark?: "next" | "queue";
  emptyText: string;
  /** The centre's zone (hand-in times). */
  timeZone: string;
  /** OPS-10: the centre has an assessor, so lessons and homework can go to them for a second opinion. */
  canSendToAssessor?: boolean;
}) {
  const router = useRouter();
  // Only an opened item (clicked, linked to, or the next after marking) is selected and claimed; the first row shows by default (WF-11).
  const [selected, setSelected] = useState<string | null>(initialKey && rows.some((r) => rowKey(r) === initialKey) ? initialKey : null);
  const row = rows.find((r) => rowKey(r) === selected) ?? rows[0] ?? null;
  const now = useMemo(() => new Date(), []);

  const onMarked = () => {
    if (afterMark === "queue") {
      router.push("/dashboard/tutor/marking");
      router.refresh();
      return;
    }
    const i = rows.findIndex((r) => row && rowKey(r) === rowKey(row));
    const next = rows[i + 1] ?? rows[i - 1];
    setSelected(next ? rowKey(next) : null);
    router.refresh();
  };

  const list = (
    <>
      {filters.length > 0 && (
      <nav aria-label="Filter by type" className="flex flex-wrap gap-1.5 border-b border-line-soft px-4 py-3.5 dark:border-gray-700">
        {filters.map((f) => {
          const on = f.key === current;
          return (
            <Link
              key={f.key}
              href={f.href}
              aria-current={on ? "true" : undefined}
              className={`flex h-[30px] items-center gap-1 rounded-full px-3 text-xs [@media(pointer:coarse)]:h-11 ${
                on ? "bg-ink text-white dark:bg-white dark:text-ink" : "border border-line text-ink hover:border-line-hover dark:border-gray-600 dark:text-gray-200"
              }`}
            >
              {f.label} {f.count}
            </Link>
          );
        })}
      </nav>
      )}
      {rows.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-ink-2 dark:text-gray-300">{emptyText}</p>
      ) : (
        <ul>
          {rows.map((r) => {
            const Icon = KIND_ICON[r.kind];
            const at = r.submittedAt ? new Date(r.submittedAt) : null;
            const late = at ? isPastSla(at, now) : false;
            const on = row !== null && rowKey(r) === rowKey(row);
            return (
              <li key={rowKey(r)}>
                <button type="button" data-testid="queue-row" aria-current={on ? "true" : undefined} onClick={() => setSelected(rowKey(r))} className={queueRowClass(on)}>
                  <span className="flex w-full items-center gap-2">
                    <strong className="flex-1 text-sm font-semibold text-ink dark:text-white">{r.studentName}</strong>
                    {at && (
                      <span className={`font-mono text-[11px] ${late ? "text-amber-800 dark:text-amber-300" : "text-ink-2 dark:text-gray-300"}`}>
                        {ageLabel(at, now)}
                        {late && <span className="sr-only"> (past the 48 hour SLA)</span>}
                      </span>
                    )}
                  </span>
                  <span className="text-[13px] text-ink-2 dark:text-gray-300">{r.title}</span>
                  <span className="flex items-center gap-1.5">
                    <span className="flex items-center gap-1 rounded-full bg-subtle px-2 py-0.5 text-[11px] text-ink-2 dark:bg-gray-700 dark:text-gray-200">
                      <Icon className="h-[11px] w-[11px]" aria-hidden="true" />
                      {KIND_LABEL[r.kind]}
                    </span>
                    <span className="truncate text-[11px] text-ink-2 dark:text-gray-300">{r.meta}</span>
                    {r.heldBy && <span className="shrink-0 text-[11px] font-semibold text-amber-800 dark:text-amber-300">{beingMarkedBy({ markerName: r.heldBy })}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );

  return (
    <QueueLayout
      header={header}
      listLabel="Work to mark"
      list={list}
      preview={row ? <WorkPreview row={row} timeZone={timeZone} /> : <p className="text-sm text-ink-2 dark:text-gray-300">Choose an item to see the work.</p>}
      panel={row ? <MarkPanel key={rowKey(row)} row={row} opened={rowKey(row) === selected} onMarked={onMarked} canSendToAssessor={canSendToAssessor} /> : undefined}
      footer={footer}
    />
  );
}

function WorkPreview({ row, timeZone }: { row: TutorMarkRow; timeZone: string }) {
  const who = row.studentName;
  return (
    <>
      <div>
        <h2 className="text-lg font-semibold text-ink dark:text-white">
          {who} · {row.title}
        </h2>
        <p className="text-[13px] text-ink-2 dark:text-gray-300">
          {[row.meta, row.submittedAt ? `handed in ${ageLabel(new Date(row.submittedAt))} ago` : null, row.lesson?.timeSpentMinutes != null ? `${row.lesson.timeSpentMinutes} min spent` : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      {row.kind === "lesson" && row.lesson && (
        <>
          <section className="flex flex-col gap-1.5 rounded-[14px] border border-line bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
            <h3 className={h3}>The lesson</h3>
            <p className="text-sm text-ink dark:text-gray-100">{row.lesson.description ?? row.title}</p>
            {row.lesson.objectives.length > 0 && (
              <ul className="list-disc pl-5 text-sm text-ink-2 dark:text-gray-300">
                {row.lesson.objectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            )}
          </section>
          <h3 className={h3}>What {who} did</h3>
          <AttemptReview attempts={row.work} timeZone={timeZone} emptyText="No answers recorded on this lesson's exercises. Check the student's paper work or ask them before marking." />
        </>
      )}

      {row.kind === "homework" && (
        <>
          <h3 className="text-base font-semibold text-ink dark:text-white">What the student answered</h3>
          <AttemptReview attempts={row.work} timeZone={timeZone} emptyText="The student hasn't submitted any answers for this homework." />
        </>
      )}

      {row.kind === "paper" && row.paper && (
        <>
          {row.paper.mimeType === "application/pdf" ? (
            <object data={`/api/academic/paper-work/${row.id}/file`} type="application/pdf" className="min-h-[640px] w-full flex-1 rounded-[14px] border border-line dark:border-gray-700" aria-label={`Paper work from ${who}`}>
              <a href={`/api/academic/paper-work/${row.id}/file`} className="underline">
                Open the scanned work
              </a>
            </object>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- private, session-authorised file route
            <img src={`/api/academic/paper-work/${row.id}/file`} alt={`Scanned paper work from ${who}`} className="max-h-[80vh] w-full rounded-[14px] border border-line object-contain dark:border-gray-700" />
          )}
          <p className="flex items-center gap-1.5 text-xs text-ink-2 dark:text-gray-300">
            <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
            Photographed in your session.{" "}
            <a href={`/api/academic/paper-work/${row.id}/file`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              Open full size
            </a>
          </p>
        </>
      )}
    </>
  );
}

const MARK_KIND = { lesson: "LESSON", paper: "PAPER", homework: "HOMEWORK" } as const;

function MarkPanel({ row, opened, onMarked, canSendToAssessor }: { row: TutorMarkRow; opened: boolean; onMarked: () => void; canSendToAssessor: boolean }) {
  const criteria = rubricFor(row.subject, row.strand);
  const [heldBy, setHeldBy] = useState<string | null>(row.heldBy ?? null);
  // WF-11: opening the item claims it, so the assessor's queue shows "Being marked by …". Merely showing it doesn't.
  useEffect(() => {
    if (!opened || row.heldBy) return;
    fetch("/api/v1/marking-queue/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: MARK_KIND[row.kind], itemId: row.id }) })
      .then(async (res) => {
        if (res.status === 409) setHeldBy(((await res.json().catch(() => ({}))) as { markerName?: string }).markerName ?? "someone else");
      })
      .catch(() => undefined);
  }, [opened, row.kind, row.id, row.heldBy]);
  const auto = autoScoreOf(row.work);
  // Lessons are marked as a percentage; homework out of its total; paper out of a total the tutor sets.
  const fixedOutOf = row.kind === "lesson" ? 100 : row.kind === "homework" ? row.homework?.maxScore ?? 100 : null;
  const start = row.kind === "paper" ? row.paper?.score ?? null : row.kind === "homework" && row.homework?.score != null ? row.homework.score : suggestedScore(auto, fixedOutOf ?? 100);
  const [score, setScore] = useState(start === null ? "" : String(start));
  const [outOf, setOutOf] = useState(String(fixedOutOf ?? row.paper?.maxScore ?? 10));
  const [rubricOpen, setRubricOpen] = useState(auto === null); // optional when the work was auto-marked
  const [rubric, setRubric] = useState<(number | null)[]>(Array(criteria.length).fill(null));
  const [feedback, setFeedback] = useState(row.homework?.feedback ?? row.paper?.feedback ?? "");
  const [error, setError] = useState<string | null>(null);
  // OPS-10: paper is already the assessor's in a centre with one, so only lessons and homework can be sent.
  const canSend = canSendToAssessor && row.kind !== "paper";
  const [toAssessor, setToAssessor] = useState(false);
  const [pending, start_] = useTransition();
  const max = Number(outOf);

  const scoreRubric = (ci: number, v: number) => {
    const next = rubric.map((x, i) => (i === ci ? v : x));
    setRubric(next);
    const s = rubricToScore(next, max > 0 ? max : 100);
    if (s !== null) setScore(String(s));
  };

  const sendToAssessor = () =>
    start_(async () => {
      setError(null);
      const res = await fetch("/api/v1/marking-queue/flag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: MARK_KIND[row.kind], itemId: row.id }),
      }).catch(() => null);
      if (!res?.ok) {
        setError(((await res?.json().catch(() => ({}))) as { error?: string } | undefined)?.error ?? "Couldn't send it. Try again.");
        return;
      }
      onMarked();
    });

  const send = (action: "mark" | "revise") =>
    start_(async () => {
      setError(null);
      const n = Number(score);
      const scored = score !== "" && Number.isFinite(n);
      if (action === "mark" && (!scored || n < 0 || !(max > 0) || n > max)) {
        setError(`Enter a score from 0 to ${max > 0 ? max : "the total"}.`);
        return;
      }
      let res: Response | null = null;
      if (row.kind === "lesson" && row.lesson) {
        res = await fetch(`/api/v1/student-placements/${row.lesson.placementId}/lesson-completions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lessonId: row.lesson.lessonId, status: action === "mark" ? "MARKED" : "NEEDS_REVISION", feedback: feedback || undefined, ...(scored && { score: n }) }),
        }).catch(() => null);
      } else if (row.kind === "homework") {
        res = await fetch(`/api/v1/homework/${row.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "GRADED", totalScore: n, feedback }),
        }).catch(() => null);
      } else {
        res = await fetch(`/api/academic/paper-work/${row.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ score: n, maxScore: max, feedback }),
        }).catch(() => null);
      }
      if (!res?.ok) {
        setError(((await res?.json().catch(() => ({}))) as { error?: string } | undefined)?.error ?? "Couldn't save the mark. Try again.");
        return;
      }
      onMarked();
    });

  const total = rubric.reduce<number>((a, b) => a + (b ?? 0), 0);
  return (
    <>
      <div className="flex items-center">
        <h2 className="flex-1 text-base font-semibold text-ink dark:text-white">Mark</h2>
        <span className="mr-2 rounded-full border border-line px-2 py-0.5 text-[11px] text-ink-2 dark:border-gray-600 dark:text-gray-300">{OWNER_LABEL.TUTOR}</span>
        {auto && (
          <span className="font-mono text-xs text-ink-2 dark:text-gray-300">
            Auto {auto.score} / {auto.max}
          </span>
        )}
      </div>
      {heldBy && (
        <p role="status" className="flex gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
          <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {beingMarkedBy({ markerName: heldBy })}. You can read it; they finish it.
        </p>
      )}
      {auto && (
        <p className="flex gap-1.5 text-xs text-ink-2 dark:text-gray-300">
          <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Auto-marked, so the score is filled in from the answers. Check the ones that need your judgement; the rubric is optional.
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <label htmlFor="mark-score" className="text-sm font-medium text-ink dark:text-white">
            {row.kind === "lesson" ? "Score (0–100)" : "Score"}
          </label>
          <input id="mark-score" type="number" inputMode="decimal" min={0} max={max > 0 ? max : undefined} step="0.5" value={score} onChange={(e) => setScore(e.target.value)} className={`${inputClass} mt-1`} />
        </div>
        {row.kind === "paper" ? (
          <div className="w-28">
            <label htmlFor="mark-out-of" className="text-sm font-medium text-ink dark:text-white">
              Out of
            </label>
            <input id="mark-out-of" type="number" min={1} step="0.5" value={outOf} onChange={(e) => setOutOf(e.target.value)} className={`${inputClass} mt-1`} />
          </div>
        ) : (
          row.kind === "homework" && <p className="pb-3 text-sm text-ink-2 dark:text-gray-300">out of {max}</p>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-[14px] border border-line-soft p-3 dark:border-gray-700">
        <button type="button" aria-expanded={rubricOpen} aria-controls="mark-rubric" onClick={() => setRubricOpen((o) => !o)} className="flex min-h-9 items-center gap-2 text-left text-sm font-medium text-ink [@media(pointer:coarse)]:min-h-11 dark:text-white">
          <span className="flex-1">Rubric{auto ? " (optional)" : ""}</span>
          <span className="font-mono text-xs text-ink-2 dark:text-gray-300" aria-live="polite">
            {total} / {criteria.length * 4}
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${rubricOpen ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        {rubricOpen && (
          <div id="mark-rubric" className="flex flex-col gap-3">
            {criteria.map((c, ci) => (
              <fieldset key={c.name} className="flex flex-col gap-1.5">
                <legend className="mb-1.5 flex w-full justify-between text-[13px]">
                  <span className="font-medium text-ink dark:text-white">{c.name}</span>
                  <span className="text-xs text-ink-3 dark:text-gray-400">{c.hint}</span>
                </legend>
                <div className="grid grid-cols-5 gap-1">
                  {[0, 1, 2, 3, 4].map((v) => {
                    const on = rubric[ci] === v;
                    return (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={on}
                        aria-label={`${c.name}: ${v} of 4`}
                        onClick={() => scoreRubric(ci, v)}
                        className={`h-9 rounded-lg border text-sm font-medium [@media(pointer:coarse)]:h-11 ${
                          on ? "border-role-tutor bg-role-tutor text-white" : "border-line bg-white text-ink hover:border-line-hover dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
                        }`}
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
            <p className="text-xs text-ink-2 dark:text-gray-300">Scoring every criterion fills in the score; you can still change it.</p>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="mark-feedback" className="text-sm font-medium text-ink dark:text-white">
          Feedback to student
        </label>
        <div className="flex flex-wrap gap-1.5">
          {PROMPTS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setFeedback((f) => `${f}${f && !f.endsWith("\n") ? "\n" : ""}${p.text}`)}
              className="h-[30px] rounded-full border border-line bg-paper px-2.5 text-xs text-ink-2 hover:border-line-hover [@media(pointer:coarse)]:h-11 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-200"
            >
              + {p.label}
            </button>
          ))}
        </div>
        <textarea
          id="mark-feedback"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          maxLength={2000}
          aria-describedby="mark-feedback-help"
          className="min-h-24 resize-y rounded-[10px] border border-line-hover px-3 py-2.5 font-read text-sm leading-snug text-ink dark:border-gray-600 dark:bg-gray-900 dark:text-white"
        />
        <span id="mark-feedback-help" className="text-xs text-ink-3 dark:text-gray-400">
          Describe the work and the next step. Parents see this too.
        </span>
      </div>

      <FormMessage>{error}</FormMessage>

      {canSend && (
        <label className="flex min-h-11 items-start gap-2 text-sm text-ink dark:text-white">
          <input type="checkbox" checked={toAssessor} onChange={(e) => setToAssessor(e.target.checked)} disabled={heldBy !== null} className="mt-0.5 h-4 w-4" aria-describedby="to-assessor-help" />
          <span>
            Send to an assessor for a second opinion
            <span id="to-assessor-help" className="block text-xs text-ink-3 dark:text-gray-400">
              The assessor marks it instead of you. It leaves your queue.
            </span>
          </span>
        </label>
      )}

      {toAssessor ? (
        <button type="button" disabled={pending || heldBy !== null} onClick={sendToAssessor} className="mt-auto flex h-[46px] items-center justify-center gap-2 rounded-xl bg-[var(--role-ink,#1C2430)] text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-ink">
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Send to assessor
        </button>
      ) : (
      <div className={`mt-auto grid gap-2 ${row.kind === "lesson" ? "grid-cols-[1fr_1.4fr]" : "grid-cols-1"}`}>
        {row.kind === "lesson" && (
          <button type="button" disabled={pending || heldBy !== null} onClick={() => send("revise")} className="h-[46px] rounded-xl border border-line-hover bg-white text-sm text-ink disabled:opacity-60 dark:border-gray-600 dark:bg-gray-900 dark:text-white">
            Needs revision
          </button>
        )}
        <button type="button" disabled={pending || heldBy !== null} onClick={() => send("mark")} className="flex h-[46px] items-center justify-center gap-2 rounded-xl bg-[var(--role-ink,#1C2430)] text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-ink">
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {row.kind === "lesson" ? "Mark complete" : row.kind === "homework" ? (row.homework?.status === "GRADED" ? "Update grade" : "Save grade") : "Save mark"}
        </button>
      </div>
      )}
    </>
  );
}

"use client";
// @featuretrace:assessor-queue — Three panes: filterable queue (oldest first) | the work | rubric (0–4 per criterion), feedback, Release & next.
// Layer: frontend
// Data flow: rows (server) → open (click, ?item=, Release & next; not the default first row) → POST /api/v1/marking-queue/claim (WF-11: opening claims) → POST /api/v1/marking-queue/marks (draft | release)
//            → router.refresh() → next item; held or other-owner items read-only
// Related: app/dashboard/assessor/page.tsx
//          app/api/v1/marking-queue/marks/route.ts
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { FileText, Info, Laptop, Loader2, ScanLine, TrendingUp, type LucideIcon } from "lucide-react";
import AttemptReview from "@/components/exercises/AttemptReview";
import { ageLabel, isPastSla, type QueueKpis, type QueueType } from "@/lib/marking/queue";
import { beingMarkedBy, OWNER_ERROR, OWNER_LABEL } from "@/lib/marking/ownership";
import type { QueueRowView } from "@/lib/marking/load";
import { FormMessage } from "@/components/ui/Banner";

const TYPE_ICON: Record<QueueType, LucideIcon> = { Paper: FileText, Online: Laptop, Test: TrendingUp };
const PILL_LABEL: Record<"All" | QueueType, string> = { All: "All", Paper: "Paper", Online: "Online", Test: "Tests" };
const PROMPTS = [
  { label: "What went well", text: "What went well: " },
  { label: "Next step", text: "Next step: " },
  { label: "Strategy to try", text: "A strategy to try: " },
];

const hours = (h: number | null) => (h === null ? "—" : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} d`);

export default function AssessorQueue({
  rows, counts, kpis, type, initialId, canModerate, showOwner, timeZone, title = "Marking queue", showFilters = true, emptyText = "Nothing waiting. New work appears here as students hand it in.",
}: {
  /** Leaders see every item, so each row says whose it is (WF-11). */
  showOwner: boolean;
  timeZone: string;
  /** A filtered view (e.g. Promotion tests) names itself and hides the type pills. */
  title?: string;
  showFilters?: boolean;
  emptyText?: string;
  rows: QueueRowView[];
  counts: Record<"All" | QueueType, number>;
  kpis: QueueKpis;
  type: QueueType | null;
  initialId: string | null;
  canModerate: boolean;
}) {
  const router = useRouter();
  // Only an item the user opened (clicked, linked to, or "Release & next") is selected; the first row shows by default but isn't claimed (WF-11).
  const [selectedId, setSelectedId] = useState<string | null>(initialId && rows.some((r) => r.id === initialId) ? initialId : null);
  const current = rows.find((r) => r.id === selectedId) ?? rows[0] ?? null;
  const now = useMemo(() => new Date(), []);

  return (
    <main id="main-content" className="flex scroll-mt-20 min-h-[calc(100vh-64px-48px)] flex-col">
      <header className="flex flex-wrap items-center gap-5 border-b border-line bg-white px-7 py-[18px] dark:border-gray-700 dark:bg-gray-800">
        <h1 className="flex-1 text-[22px] font-semibold text-ink dark:text-white">{title}</h1>
        <dl className="flex flex-wrap gap-7 text-[13px] text-ink-2 dark:text-gray-300">
          {[
            [String(kpis.waiting), "waiting", false],
            [String(kpis.pastSla), "past 48 h SLA", kpis.pastSla > 0],
            [hours(kpis.medianTurnaroundHours), "median turnaround", false],
            [String(kpis.markedThisWeek), "marked this week", false],
          ].map(([v, l, warn]) => (
            <div key={l as string} className="flex flex-col-reverse">
              <dt>{l}</dt>
              <dd className={`text-xl font-semibold ${warn ? "text-amber-700 dark:text-amber-300" : "text-ink dark:text-white"}`}>{v}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)_380px]">
        <section aria-label="Queue" className="border-r border-line bg-white dark:border-gray-700 dark:bg-gray-800">
          {showFilters && <nav aria-label="Filter by type" className="flex flex-wrap gap-1.5 border-b border-line-soft px-4 py-3.5 dark:border-gray-700">
            {(["All", "Paper", "Online", "Test"] as const).map((t) => {
              const on = (type ?? "All") === t;
              const Icon = t === "All" ? null : TYPE_ICON[t];
              return (
                <Link
                  key={t}
                  href={t === "All" ? "/dashboard/assessor" : `/dashboard/assessor?type=${t}`}
                  aria-current={on ? "true" : undefined}
                  className={`flex h-[30px] items-center gap-1 rounded-full px-3 text-xs [@media(pointer:coarse)]:h-11 ${
                    on ? "bg-ink text-white dark:bg-white dark:text-ink" : "border border-line text-ink hover:border-line-hover dark:border-gray-600 dark:text-gray-200"
                  }`}
                >
                  {Icon && <Icon className="h-3 w-3" aria-hidden="true" />}
                  {PILL_LABEL[t]} {counts[t]}
                </Link>
              );
            })}
          </nav>}
          {rows.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-2 dark:text-gray-300">{emptyText}</p>
          ) : (
            <ul>
              {rows.map((r) => {
                const Icon = TYPE_ICON[r.type];
                const late = isPastSla(new Date(r.submittedAt), now);
                const on = r.id === current?.id;
                return (
                  <li key={`${r.kind}-${r.id}`}>
                    <button
                      type="button"
                      data-testid="queue-row"
                      aria-current={on ? "true" : undefined}
                      onClick={() => setSelectedId(r.id)}
                      className={`flex w-full flex-col gap-1.5 border-b border-[#F3F0EA] px-4 py-3.5 text-left dark:border-gray-700 ${
                        on ? "bg-[#F8EAF2] dark:bg-fuchsia-950/40" : "hover:bg-paper dark:hover:bg-gray-700"
                      }`}
                    >
                      <span className="flex w-full items-center gap-2">
                        <strong className="flex-1 text-sm font-semibold text-ink dark:text-white">{r.studentName}</strong>
                        <span className={`font-mono text-[11px] ${late ? "text-amber-700 dark:text-amber-300" : on ? "text-ink-2 dark:text-gray-300" : "text-ink-3 dark:text-gray-400"}`}>
                          {ageLabel(new Date(r.submittedAt), now)}
                          {late && <span className="sr-only"> (past the 48 hour SLA)</span>}
                        </span>
                      </span>
                      <span className="text-[13px] text-ink-2 dark:text-gray-300">{r.title}</span>
                      <span className="flex items-center gap-1.5">
                        <span className="flex items-center gap-1 rounded-full bg-subtle px-2 py-0.5 text-[11px] text-ink-2 dark:bg-gray-700 dark:text-gray-200">
                          <Icon className="h-[11px] w-[11px]" aria-hidden="true" />
                          {r.type}
                        </span>
                        {showOwner && <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-ink-2 dark:border-gray-600 dark:text-gray-300">{OWNER_LABEL[r.owner]}</span>}
                        {r.tutorName && <span className={`text-[11px] ${on ? "text-ink-2 dark:text-gray-300" : "text-ink-3 dark:text-gray-400"}`}>{r.tutorName}</span>}
                        {r.heldBy ? (
                          <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">{beingMarkedBy({ markerName: r.heldBy })}</span>
                        ) : (
                          r.draft && r.draft.scores.length > 0 && <span className="text-[11px] font-semibold text-[#8E3168] dark:text-fuchsia-300">Draft</span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {current ? (
          <MarkPanes
            key={`${current.kind}-${current.id}`}
            row={current}
            opened={current.id === selectedId}
            canModerate={canModerate}
            timeZone={timeZone}
            onReleased={() => {
              const i = rows.findIndex((r) => r.id === current.id);
              setSelectedId(rows[i + 1]?.id ?? rows[i - 1]?.id ?? null);
              router.refresh();
            }}
            onSaved={() => router.refresh()}
          />
        ) : (
          <div className="hidden lg:block" />
        )}
      </div>
    </main>
  );
}

function MarkPanes({ row, opened, canModerate, timeZone, onReleased, onSaved }: { row: QueueRowView; opened: boolean; canModerate: boolean; timeZone: string; onReleased: () => void; onSaved: () => void }) {
  const n = row.criteria.length;
  const [heldBy, setHeldBy] = useState<string | null>(row.heldBy);
  // WF-11: opening the item claims it for the owner role, so the other queue shows "Being marked by …". Merely showing it doesn't.
  useEffect(() => {
    if (!opened || !row.claimOnOpen || row.heldBy) return;
    fetch("/api/v1/marking-queue/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: row.kind, itemId: row.id }) })
      .then(async (res) => {
        if (res.status === 409) setHeldBy(((await res.json().catch(() => ({}))) as { markerName?: string }).markerName ?? "someone else");
      })
      .catch(() => undefined);
  }, [opened, row.kind, row.id, row.claimOnOpen, row.heldBy]);
  const readOnly = !row.canMark || heldBy !== null;
  const auto = row.autoScore ?? null;
  const [scores, setScores] = useState<(number | null)[]>(row.draft?.scores.length === n ? row.draft.scores : Array(n).fill(null));
  const [feedback, setFeedback] = useState(row.draft?.feedback ?? "");
  const [moderation, setModeration] = useState(row.draft?.moderation ?? false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const total = scores.reduce<number>((a, b) => a + (b ?? 0), 0);
  // Auto-marked work asks only for a score check and feedback: an unscored rubric releases the auto score.
  const complete = (scores.every((s) => s !== null) || (auto !== null && scores.every((s) => s === null))) && feedback.trim().length > 0;

  const submit = (release: boolean) =>
    start(async () => {
      setError(null);
      setSaved(null);
      const res = await fetch("/api/v1/marking-queue/marks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: row.kind, itemId: row.id, subject: row.subject, scores, feedback, moderation, release }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(body.error ?? "Couldn't save the mark. Try again.");
        return;
      }
      if (release) onReleased();
      else {
        setSaved("Draft saved.");
        onSaved();
      }
    });

  return (
    <>
      <section aria-label="Work" className="flex min-w-0 flex-col gap-3.5 px-6 py-[22px]">
        <div>
          <h2 className="text-lg font-semibold text-ink dark:text-white">
            {row.studentName} · {row.title}
          </h2>
          <p className="text-[13px] text-ink-2 dark:text-gray-300">
            {[row.meta, `submitted ${ageLabel(new Date(row.submittedAt))} ago`].filter(Boolean).join(" · ")}
          </p>
        </div>
        {row.work && row.work.length > 0 ? (
          <>
            {auto && (
              <p className="font-mono text-xs text-ink-2 dark:text-gray-300">
                Auto-marked: {auto.score} / {auto.max}
              </p>
            )}
            <AttemptReview attempts={row.work} emptyText="" timeZone={timeZone} heading="h3" />
          </>
        ) : row.fileUrl ? (
          row.fileMime === "application/pdf" ? (
            <object data={row.fileUrl} type="application/pdf" className="min-h-[640px] w-full flex-1 rounded-[14px] border border-line" aria-label={`Paper work from ${row.studentName}`}>
              <a href={row.fileUrl} className="underline">Open the scanned work</a>
            </object>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- private, session-authorised file route
            <img src={row.fileUrl} alt={`Scanned paper work from ${row.studentName}`} className="max-h-[80vh] w-full rounded-[14px] border border-line object-contain" />
          )
        ) : (
          <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center gap-2 rounded-[14px] border border-line bg-[repeating-linear-gradient(45deg,#F6F4EF_0_10px,#EFECE5_10px_20px)] p-6 text-center text-sm text-ink-2 dark:border-gray-700 dark:bg-none dark:text-gray-300">
            <ScanLine className="h-7 w-7" aria-hidden="true" />
            <p>{row.kind === "PROMOTION" ? "Recorded by the tutor." : "Submitted online."}</p>
            {row.autoScore && (
              <p className="font-mono text-xs">
                {row.kind === "PROMOTION" ? "Tutor's paper score" : "Auto-marked"}: {row.autoScore.score} / {row.autoScore.max}
              </p>
            )}
          </div>
        )}
        <p className="flex items-center gap-1.5 text-xs text-ink-2 dark:text-gray-300">
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          {row.type === "Paper" ? `Uploaded from the session console${row.tutorName ? ` (${row.tutorName}'s session)` : ""}, labelled with QR.` : row.tutorName ? `Set by ${row.tutorName}.` : "Handed in online."}
        </p>
      </section>

      <section aria-label="Rubric" className="flex flex-col gap-[18px] border-l border-line bg-white px-[22px] py-[22px] dark:border-gray-700 dark:bg-gray-800 lg:col-span-2 xl:col-span-1">
        <div className="flex items-center">
          <h2 className="flex-1 text-base font-semibold text-ink dark:text-white">Rubric{auto ? " (optional)" : ""}</h2>
          <span className="font-mono text-sm font-medium text-ink dark:text-white" aria-live="polite">
            {total} / {n * 4}
          </span>
        </div>
        {(readOnly || auto) && (
          <p role="status" className="flex gap-1.5 text-xs text-ink-2 dark:text-gray-300">
            <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {heldBy
              ? `${beingMarkedBy({ markerName: heldBy })}. You can read it; they finish it.`
              : !row.canMark
                ? OWNER_ERROR[row.owner]
                : "Auto-marked: check the score against the answers and add feedback. Leave the rubric blank to release the auto score."}
          </p>
        )}
        {row.criteria.map((c, ci) => (
          <fieldset key={c.name} disabled={readOnly} className="flex flex-col gap-2">
            <legend className="mb-2 flex w-full justify-between text-sm">
              <span className="font-medium text-ink dark:text-white">{c.name}</span>
              <span className="text-xs text-ink-3 dark:text-gray-400">{c.hint}</span>
            </legend>
            <div className="grid grid-cols-5 gap-1">
              {[0, 1, 2, 3, 4].map((v) => {
                const on = scores[ci] === v;
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${c.name}: ${v} of 4`}
                    onClick={() => setScores((s) => s.map((x, i) => (i === ci ? v : x)))}
                    className={`h-[38px] rounded-lg border text-sm font-medium [@media(pointer:coarse)]:h-11 ${
                      on ? "border-role-assessor bg-role-assessor text-white" : "border-line bg-white text-ink hover:border-line-hover dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
                    }`}
                  >
                    {v}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
        <div className="flex flex-col gap-2">
          <label htmlFor="mark-feedback" className="text-sm font-medium text-ink dark:text-white">
            Feedback to student
          </label>
          <div className="flex flex-wrap gap-1.5">
            {PROMPTS.map((p) => (
              <button
                key={p.label}
                type="button"
                disabled={readOnly}
                onClick={() => setFeedback((f) => `${f}${f && !f.endsWith("\n") ? "\n" : ""}${p.text}`)}
                className="h-[30px] rounded-full border border-[#E8D3E0] bg-[#FBF4F8] px-2.5 text-xs text-[#8E3168] [@media(pointer:coarse)]:h-11 dark:border-fuchsia-800 dark:bg-fuchsia-950/40 dark:text-fuchsia-200"
              >
                + {p.label}
              </button>
            ))}
          </div>
          <textarea
            id="mark-feedback"
            readOnly={readOnly}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            aria-describedby="mark-feedback-help"
            className="min-h-24 resize-y rounded-[10px] border border-line-hover px-3 py-2.5 font-read text-sm leading-snug text-ink dark:border-gray-600 dark:bg-gray-900 dark:text-white"
          />
          <span id="mark-feedback-help" className="text-xs text-ink-3 dark:text-gray-400">
            Describe the work and the next step. Parents see this too.
          </span>
        </div>
        {canModerate && (
          <label className="flex min-h-11 items-center gap-2.5 text-[13px] text-ink-2 dark:text-gray-300">
            <input type="checkbox" disabled={readOnly} checked={moderation} onChange={(e) => setModeration(e.target.checked)} className="h-[18px] w-[18px]" />
            Send to moderation (second marker)
          </label>
        )}
        <FormMessage>{error}</FormMessage>
        <FormMessage tone="done">{saved}</FormMessage>
        <div className="mt-auto grid grid-cols-[1fr_1.4fr] gap-2">
          <button
            type="button"
            disabled={pending || readOnly}
            onClick={() => submit(false)}
            className="h-[46px] rounded-xl border border-line-hover bg-white text-sm text-ink disabled:opacity-60 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
          >
            Save draft
          </button>
          <button
            type="button"
            disabled={pending || readOnly || !complete}
            onClick={() => submit(true)}
            className="flex h-[46px] items-center justify-center gap-2 rounded-xl bg-role-assessor text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-[#C9C4BC]"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Release &amp; next
          </button>
        </div>
      </section>
    </>
  );
}

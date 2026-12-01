"use client";
// @featuretrace:tutoring-console — Tutor console: every student as a tile sorted by need; focus mode for one student.
// @featuretrace:help-request — Focus panel: one-tap help steps + quick reply + link to the request's detail page.
// Layer: frontend
// Data flow: console page props → POST visits, PATCH help-requests, POST tutor-notes, PUT session status → router.refresh (centre-scoped)
// Related: lib/tutoring/console.ts
//          app/dashboard/tutor/sessions/[id]/live/page.tsx
//          components/tutoring/PlanEditor.tsx
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { HelpRequestStatus, PlanItemKind, SessionStatus } from "@prisma/client";
import PlanEditor, { type StudentPlanView } from "@/components/tutoring/PlanEditor";
import { NEED_LABEL, type NeedState } from "@/lib/tutoring/console";
import PaperMarkForm, { type PaperView } from "@/components/tutoring/PaperMarkForm";
import PaperUpload from "@/components/tutoring/PaperUpload";
import HelpRequestActions from "@/components/help/HelpRequestActions";
import { helpActions } from "@/lib/help-requests";

export interface ConsoleTile {
  enrollmentId: string;
  studentId: string;
  studentName: string;
  lessonTitle: string | null;
  state: NeedState;
  reason: string;
  current: { kind: PlanItemKind; title: string } | null;
  minutesOnItem: number | null;
  activeMinutes: number;
  minutesSinceVisit: number | null;
  help: { id: string; status: HelpRequestStatus; priority: string; message: string | null } | null;
}

export interface ConsoleFocus {
  plan: StudentPlanView;
  workRecord: { id: string; type: string; at: string }[];
  paper: PaperView[];
}

interface Props {
  session: { id: string; title: string; status: SessionStatus };
  tiles: ConsoleTile[];
  focusId: string | null;
  focus: ConsoleFocus | null;
}

const STATE_CLS: Record<NeedState, string> = {
  help: "border-red-600 bg-red-50 dark:bg-red-950/40",
  idle: "border-orange-500 bg-orange-50 dark:bg-orange-950/30",
  stuck: "border-amber-500 bg-amber-50 dark:bg-amber-950/30",
  on_track: "border-green-500 bg-white dark:bg-gray-800",
  done: "border-gray-300 bg-gray-50 dark:border-gray-600 dark:bg-gray-800/60",
};
const BADGE_CLS: Record<NeedState, string> = {
  help: "bg-red-600 text-white",
  idle: "bg-orange-500 text-white",
  stuck: "bg-amber-400 text-gray-900",
  on_track: "bg-green-600 text-white",
  done: "bg-gray-400 text-white",
};
const KIND: Record<PlanItemKind, string> = { COMPUTER: "Computer", TUTOR_LED: "With you", WRITTEN: "Written" };
const EVENT: Record<string, string> = {
  EXERCISE_START: "Started an exercise",
  EXERCISE_SUBMIT: "Submitted an exercise",
  PAPER_UPLOAD: "Paper work uploaded",
  PAPER_MARKED: "Paper work marked",
  TUTOR_NOTE: "Tutor note added",
  HELP_REQUESTED: "Asked for help",
  PLAN_ACTIVITY_STARTED: "Started a plan item",
  PLAN_ACTIVITY_COMPLETED: "Finished a plan item",
  TUTOR_VISIT: "Tutor visit",
};
const btn = "rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none focus-visible:ring-4 disabled:opacity-50";
const REFRESH_MS = 15_000;

export default function TutorConsole({ session, tiles, focusId, focus }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const focused = tiles.find((t) => t.enrollmentId === focusId) ?? null;

  // Live view: re-read the server state while the session runs.
  useEffect(() => {
    if (session.status !== "LIVE") return;
    const t = setInterval(() => router.refresh(), REFRESH_MS);
    return () => clearInterval(t);
  }, [router, session.status]);

  async function call(url: string, method: string, body: object): Promise<boolean> {
    setBusy(true);
    setError(null);
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "That didn't work");
    setBusy(false);
    return res.ok;
  }

  async function openFocus(t: ConsoleTile): Promise<void> {
    await call(`/api/academic/sessions/${session.id}/visits`, "POST", { enrollmentId: t.enrollmentId });
    router.push(`?focus=${t.enrollmentId}`, { scroll: false });
  }
  async function addNote(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (!focused || !note.trim()) return;
    if (await call("/api/v1/tutor-notes", "POST", { studentId: focused.studentId, enrollmentId: focused.enrollmentId, content: note.trim(), visibility: "INTERNAL" })) {
      setNote("");
      router.refresh();
    }
  }
  async function setStatus(status: SessionStatus): Promise<void> {
    if (await call(`/api/academic/sessions/${session.id}`, "PUT", { status })) router.refresh();
  }

  const counts = tiles.reduce<Partial<Record<NeedState, number>>>((acc, t) => ({ ...acc, [t.state]: (acc[t.state] ?? 0) + 1 }), {});

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 shadow dark:bg-gray-800">
        <h1 className="flex-1 text-2xl font-bold text-gray-900 dark:text-white">{session.title}</h1>
        <p className="text-sm text-gray-600 dark:text-gray-300" aria-live="polite">
          {(Object.keys(NEED_LABEL) as NeedState[])
            .filter((s) => counts[s])
            .map((s) => `${counts[s]} ${NEED_LABEL[s].toLowerCase()}`)
            .join(" · ") || "No students"}
        </p>
        <a href={`/dashboard/tutor/sessions/${session.id}/labels`} className={`${btn} text-blue-700 underline hover:text-blue-900 dark:text-blue-300`}>
          Paper labels
        </a>
        {session.status === "SCHEDULED" && (
          <button type="button" disabled={busy} onClick={() => setStatus("LIVE")} className={`${btn} bg-green-600 text-white hover:bg-green-700`}>
            Start session
          </button>
        )}
        {session.status === "LIVE" && (
          <button type="button" disabled={busy} onClick={() => setStatus("COMPLETED")} className={`${btn} bg-gray-700 text-white hover:bg-gray-800`}>
            End session
          </button>
        )}
      </header>

      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}

      <div className={`grid gap-6 ${focused ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" : ""}`}>
        <ul aria-label="Students by need" className={`grid gap-3 ${focused ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5"}`}>
          {tiles.map((t) => (
            <li key={t.enrollmentId}>
              <button
                type="button"
                data-testid="console-tile"
                aria-pressed={t.enrollmentId === focusId}
                onClick={() => openFocus(t)}
                className={`h-full w-full rounded-xl border-2 p-3 text-left shadow-sm transition hover:shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300 ${STATE_CLS[t.state]} ${t.enrollmentId === focusId ? "ring-4 ring-blue-500" : ""}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-gray-900 dark:text-white">{t.studentName}</span>
                  <span data-testid="tile-state" className={`rounded-full px-2 py-0.5 text-xs font-bold ${BADGE_CLS[t.state]}`}>{NEED_LABEL[t.state]}</span>
                </span>
                <span className="mt-1 block text-sm text-gray-700 dark:text-gray-200">
                  {t.current ? `${KIND[t.current.kind]}: ${t.current.title}` : "Plan finished"}
                </span>
                <span className="mt-1 block text-xs text-gray-600 dark:text-gray-300">
                  {t.reason}
                  {t.minutesOnItem !== null && ` · ${t.minutesOnItem} min on item`}
                  {` · ${t.activeMinutes} min active`}
                  {` · ${t.minutesSinceVisit === null ? "not visited yet" : `visited ${t.minutesSinceVisit} min ago`}`}
                </span>
                {t.help && (
                  <span className="mt-1 block text-xs font-semibold text-red-800 dark:text-red-200">
                    ✋ {t.help.priority.toLowerCase()} help{t.help.message ? `: “${t.help.message}”` : ""}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>

        {focused && focus && (
          <section aria-label={`Focus on ${focused.studentName}`} className="space-y-4 rounded-2xl bg-white p-4 shadow dark:bg-gray-800">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {focused.studentName}
                {focused.lessonTitle && <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">{focused.lessonTitle}</span>}
              </h2>
              <button type="button" onClick={() => router.push("?", { scroll: false })} className={`${btn} text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700`}>
                Close
              </button>
            </div>

            {focused.help && (
              <div className="space-y-3 rounded-lg bg-red-50 p-3 dark:bg-red-950/40">
                <p className="text-sm text-red-900 dark:text-red-100">
                  Help requested{focused.help.message ? `: “${focused.help.message}”` : ""}{" "}
                  <Link href={`/dashboard/tutor/help/${focused.help.id}`} className="font-semibold underline">
                    Details
                  </Link>
                </p>
                {/* Only staff reach the console, and staff all share the same steps. */}
                <HelpRequestActions key={focused.help.id} id={focused.help.id} actions={helpActions(focused.help.status, "TEACHER")} canReply idPrefix="console-help" />
              </div>
            )}

            <PlanEditor plans={[focus.plan]} />

            <form onSubmit={addNote} className="flex gap-2">
              <label htmlFor="focus-note" className="sr-only">Note about {focused.studentName}</label>
              <input
                id="focus-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Quick note (staff only)"
                maxLength={1000}
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
              />
              <button type="submit" disabled={busy || !note.trim()} className={`${btn} bg-blue-600 text-white hover:bg-blue-700`}>
                Add note
              </button>
            </form>

            <div className="space-y-2">
              <h3 className="font-semibold text-gray-900 dark:text-white">Paper work</h3>
              {focus.paper.map((p) => (
                <PaperMarkForm key={p.id} paper={p} />
              ))}
              <PaperUpload enrollmentId={focused.enrollmentId} label={`Photo of ${focused.studentName}'s paper work`} />
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Work record</h3>
              {focus.workRecord.length ? (
                <ol className="mt-2 space-y-1 text-sm text-gray-700 dark:text-gray-200">
                  {focus.workRecord.map((w) => (
                    <li key={w.id}>
                      <time dateTime={w.at} className="mr-2 text-gray-500 dark:text-gray-400">
                        {new Date(w.at).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" })}
                      </time>
                      {EVENT[w.type] ?? w.type}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Nothing recorded yet this session.</p>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

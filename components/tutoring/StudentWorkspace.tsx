"use client";
// @featuretrace:tutoring-workspace — The student's own session screen: what to do now, the rest of the plan, "I need help".
// Layer: frontend
// Data flow: page props → PATCH /api/academic/plan-items/[id], POST /api/v1/help-requests → router.refresh (centre-scoped)
// Related: lib/tutoring/workspace.ts
//          app/dashboard/student/session/[sessionId]/page.tsx
//          app/api/academic/plan-items/[id]/route.ts
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PaperUpload from "@/components/tutoring/PaperUpload";
import type { PlanItemKind, PlanItemStatus } from "@prisma/client";
import type { StudentWorkspaceView, WorkspaceItem } from "@/lib/tutoring/workspace";

const KIND: Record<PlanItemKind, { label: string; icon: string; cls: string }> = {
  COMPUTER: { label: "On the computer", icon: "💻", cls: "bg-blue-100 text-blue-900 dark:bg-blue-900/40 dark:text-blue-100" },
  TUTOR_LED: { label: "With your tutor", icon: "🧑‍🏫", cls: "bg-purple-100 text-purple-900 dark:bg-purple-900/40 dark:text-purple-100" },
  WRITTEN: { label: "Written work", icon: "✏️", cls: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100" },
};
const DONE_MARK: Record<PlanItemStatus, string> = { TODO: "", IN_PROGRESS: "Working on it", DONE: "Done ✓", SKIPPED: "Skipped" };
const HELP_STATUS: Record<string, string> = {
  PENDING: "Your tutor has been told you need help.",
  ACKNOWLEDGED: "Your tutor has seen your request and is coming.",
  IN_PROGRESS: "Your tutor is helping you.",
};
const bigBtn =
  "inline-flex min-h-12 items-center justify-center rounded-xl px-6 py-3 text-lg font-semibold focus:outline-none focus-visible:ring-4 disabled:opacity-50";

export default function StudentWorkspace({ ws }: { ws: StudentWorkspaceView }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [helpText, setHelpText] = useState("");
  const live = ws.session.status === "LIVE";
  const current = ws.items.find((i) => i.id === ws.currentItemId) ?? null;

  async function send(url: string, method: "PATCH" | "POST", body: object): Promise<void> {
    setBusy(true);
    setError(null);
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Something went wrong. Please ask your tutor.");
    setBusy(false);
    router.refresh();
  }
  const setStatus = (item: WorkspaceItem, status: PlanItemStatus): Promise<void> =>
    send(`/api/academic/plan-items/${item.id}`, "PATCH", { status });
  const askForHelp = (): Promise<void> =>
    send("/api/v1/help-requests", "POST", { sessionEnrollmentId: ws.enrollmentId, helpText: helpText.trim() || undefined }).then(() =>
      setHelpText(""),
    );

  const joinUrl = ws.session.sessionMode !== "PHYSICAL" ? ws.session.videoRoomUrl ?? ws.session.meetingLink : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="rounded-2xl bg-white p-6 shadow dark:bg-gray-800">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{ws.session.title}</h1>
        <p className="mt-1 text-gray-600 dark:text-gray-300">
          {ws.session.tutorName}
          {ws.lessonTitle && <> · {ws.lessonTitle}</>}
        </p>
        {!live && (
          <p className="mt-3 rounded-lg bg-gray-100 p-3 text-gray-700 dark:bg-gray-700 dark:text-gray-200">
            {ws.session.status === "SCHEDULED"
              ? `This session starts at ${new Date(ws.session.startTime).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" })}. Here is your plan.`
              : "This session has finished. Here is what you did."}
          </p>
        )}
        {live && joinUrl && (
          <a href={joinUrl} target="_blank" rel="noopener noreferrer" className={`${bigBtn} mt-4 bg-green-600 text-white hover:bg-green-700 focus-visible:ring-green-300`}>
            Join the online lesson
          </a>
        )}
      </header>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800 dark:bg-red-900/30 dark:text-red-200">
          {error}
        </p>
      )}

      <section aria-labelledby="now-title" className="rounded-2xl border-4 border-blue-500 bg-white p-6 shadow-lg dark:bg-gray-800">
        <h2 id="now-title" className="text-sm font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">
          Now
        </h2>
        {current ? (
          <div data-testid="current-item">
            <p className="mt-2 text-3xl" aria-hidden="true">{KIND[current.kind].icon}</p>
            <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">{KIND[current.kind].label}</p>
            <p className="text-lg text-gray-700 dark:text-gray-200">
              {current.exerciseTitle ?? current.title} · about {current.plannedMinutes} minutes
            </p>
            {current.kind === "TUTOR_LED" ? (
              <p className="mt-4 text-lg text-gray-700 dark:text-gray-200">Your tutor will come and work with you. Get your things ready.</p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-3">
                {current.kind === "COMPUTER" && current.exerciseId && (
                  <Link
                    href={`/dashboard/student/exercises/${current.exerciseId}?enrollment=${ws.enrollmentId}`}
                    aria-disabled={!live}
                    className={`${bigBtn} bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-300 ${live ? "" : "pointer-events-none opacity-50"}`}
                  >
                    {current.status === "IN_PROGRESS" ? "Keep going" : "Start practice"}
                  </Link>
                )}
                {current.status === "TODO" && !(current.kind === "COMPUTER" && current.exerciseId) && (
                  <button type="button" disabled={!live || busy} onClick={() => setStatus(current, "IN_PROGRESS")} className={`${bigBtn} bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-300`}>
                    Start
                  </button>
                )}
                <button type="button" disabled={!live || busy} onClick={() => setStatus(current, "DONE")} className={`${bigBtn} bg-green-600 text-white hover:bg-green-700 focus-visible:ring-green-300`}>
                  I&apos;ve finished
                </button>
              </div>
            )}
            {current.kind === "WRITTEN" && (
              <div className="mt-4 space-y-3">
                <p className="text-gray-700 dark:text-gray-200">
                  Write your answers on paper. When you finish, take a photo of your page and send it — or give your paper to your tutor.
                </p>
                {live && <PaperUpload enrollmentId={ws.enrollmentId} planItemId={current.id} label="Photo of my written work" forStudent />}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-2 text-xl text-gray-900 dark:text-white">{ws.items.length ? "All done — great work! 🎉" : "Your tutor is getting your plan ready."}</p>
        )}
      </section>

      <section aria-labelledby="help-title" className="rounded-2xl bg-white p-6 shadow dark:bg-gray-800">
        <h2 id="help-title" className="text-lg font-semibold text-gray-900 dark:text-white">Stuck?</h2>
        {ws.openHelpRequest ? (
          <div className="mt-2 space-y-2">
            <p role="status" className="text-lg text-gray-800 dark:text-gray-100">{HELP_STATUS[ws.openHelpRequest.status] ?? "Help is on the way."}</p>
            {ws.openHelpRequest.responseText && (
              <p className="rounded-lg bg-blue-50 p-3 text-lg text-blue-950 dark:bg-blue-900/30 dark:text-blue-100">
                <span className="font-semibold">Your tutor says:</span> {ws.openHelpRequest.responseText}
              </p>
            )}
            <Link href={`/dashboard/student/help/${ws.openHelpRequest.id}`} className="inline-block min-h-11 py-2 font-semibold text-blue-700 underline dark:text-blue-300">
              See your request
            </Link>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <div className="young-hide space-y-3">
              <label htmlFor="help-text" className="block text-gray-700 dark:text-gray-200">What do you need help with? (optional)</label>
              <input
                id="help-text"
                value={helpText}
                maxLength={300}
                onChange={(e) => setHelpText(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-lg dark:border-gray-600 dark:bg-gray-900 dark:text-white"
              />
            </div>
            <button type="button" data-primary disabled={!live || busy} onClick={askForHelp} className={`${bigBtn} bg-orange-500 text-white hover:bg-orange-600 focus-visible:ring-orange-300`}>
              ✋ I need help
            </button>
          </div>
        )}
      </section>

      <section aria-labelledby="plan-title" className="rounded-2xl bg-white p-6 shadow dark:bg-gray-800">
        <h2 id="plan-title" className="text-lg font-semibold text-gray-900 dark:text-white">My plan</h2>
        <ol className="mt-3 space-y-2">
          {ws.items.map((i) => (
            <li
              key={i.id}
              data-testid="workspace-item"
              aria-current={i.id === ws.currentItemId ? "step" : undefined}
              className={`flex items-center gap-3 rounded-lg p-3 ${i.id === ws.currentItemId ? "ring-2 ring-blue-500" : ""}`}
            >
              <span className={`rounded-full px-3 py-1 text-sm font-semibold ${KIND[i.kind].cls}`}>{KIND[i.kind].label}</span>
              <span className={`flex-1 ${i.status === "SKIPPED" ? "text-gray-400 line-through" : "text-gray-900 dark:text-white"}`}>{i.exerciseTitle ?? i.title}</span>
              <span className="text-sm text-gray-600 dark:text-gray-300">{DONE_MARK[i.status] || `${i.plannedMinutes} min`}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

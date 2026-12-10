"use client";
// @featuretrace:tutoring-workspace — The student's own session screen (template E): what to do now, "Stuck?", today's plan, join + device check.
// @featuretrace:lesson-plans — LP-3: the current item's level lesson with a plan offers "Learn the lesson" (?item= notes it on the plan item).
// Layer: frontend
// Data flow: page props → PATCH /api/academic/plan-items/[id], POST /api/v1/help-requests → router.refresh (centre-scoped)
// Related: lib/tutoring/workspace.ts
//          app/dashboard/student/session/[sessionId]/page.tsx
//          app/api/academic/plan-items/[id]/route.ts
//          components/tutoring/DeviceCheck.tsx
//          app/dashboard/student/lessons/[lessonId]/page.tsx (LP-3: "Learn the lesson")
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Check, Circle, Hand, Laptop, MonitorPlay, PencilLine, Play, User, type LucideIcon } from "lucide-react";
import PaperUpload from "@/components/tutoring/PaperUpload";
import DeviceCheck from "@/components/tutoring/DeviceCheck";
import { PanelCard } from "@/components/exercises/player/parts";
import { Chip } from "@/components/ui/Chip";
import { PLACE_LABEL, placeOf } from "@/lib/student-pages";
import { formatInZone } from "@/lib/academic/timezone";
import type { PlanItemKind, PlanItemStatus } from "@prisma/client";
import type { StudentWorkspaceView, WorkspaceItem } from "@/lib/tutoring/workspace";
import { HELP_ALREADY_OPEN, helpOpenText } from "@/lib/help-requests";

const KIND: Record<PlanItemKind, { label: string; Icon: LucideIcon }> = {
  COMPUTER: { label: "On the computer", Icon: Laptop },
  TUTOR_LED: { label: "With your tutor", Icon: User },
  WRITTEN: { label: "Written work", Icon: PencilLine },
};
const DONE_MARK: Record<PlanItemStatus, string> = { TODO: "", IN_PROGRESS: "Working on it", DONE: "Done", SKIPPED: "Skipped" };
const HELP_STATUS: Record<string, string> = {
  PENDING: "Your tutor has been told you need help.",
  ACKNOWLEDGED: "Your tutor has seen your request and is coming.",
  IN_PROGRESS: "Your tutor is helping you.",
};
const BIG =
  "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] px-6 text-lg font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50";
const PRIMARY = `${BIG} bg-role-student text-white hover:bg-[#0B6A73]`;
const SECONDARY = `${BIG} border-2 border-[#E2E8E6] bg-white text-ink hover:border-[#D9D4CA] dark:border-gray-600 dark:bg-gray-800 dark:text-white`;

/** `young` (ages 5–8, R2-9): no minutes, the band's help wording. */
export default function StudentWorkspace({ ws, young = false }: { ws: StudentWorkspaceView; young?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [helpText, setHelpText] = useState("");
  // WF-3a: once the tutor ends the session for this student, their screen is finished even though the others keep going.
  const endedForMe = ws.endedAt !== null;
  const live = ws.session.status === "LIVE" && !endedForMe;
  const finished = ws.session.status === "COMPLETED" || ws.session.status === "CANCELLED" || endedForMe;
  const current = ws.items.find((i) => i.id === ws.currentItemId) ?? null;
  const online = ws.session.sessionMode !== "PHYSICAL";
  const place = placeOf(ws.session.sessionMode);

  async function send(url: string, method: "PATCH" | "POST", body: object): Promise<void> {
    setBusy(true);
    setError(null);
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
      // R2-9: a request already open is not an error; the refresh shows "Your tutor knows".
      if (data.code !== HELP_ALREADY_OPEN) setError(data.error ?? "Something went wrong. Please ask your tutor.");
    }
    setBusy(false);
    router.refresh();
  }
  const setStatus = (item: WorkspaceItem, status: PlanItemStatus): Promise<void> =>
    send(`/api/academic/plan-items/${item.id}`, "PATCH", { status });
  const askForHelp = (): Promise<void> =>
    send("/api/v1/help-requests", "POST", {
      sessionEnrollmentId: ws.enrollmentId,
      helpText: helpText.trim() || undefined,
      exerciseId: current?.exerciseId ?? undefined,
    }).then(() => setHelpText(""));

  const joinUrl = online ? ws.session.videoRoomUrl ?? ws.session.meetingLink : null;
  // Centre time, as on My Sessions: the device's own zone showed a 4:25 pm session as 10:55 am to a student overseas.
  const startText = formatInZone(ws.session.startTime, ws.session.timeZone, "time");

  return (
    <div className="flex flex-col gap-7">
      <header className="flex flex-col gap-2">
        <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[34px] dark:text-white">{ws.session.title}</h1>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-read text-lg text-ink-2 dark:text-gray-300">
          <span>
            {ws.session.tutorName}
            {ws.lessonTitle && <> · {ws.lessonTitle}</>} · {startText}
          </span>
          <Chip bg={place === "room" ? "#EEF2F1" : "#EAF0FA"} ink={place === "room" ? "#0E5A62" : "#1E4A94"}>{PLACE_LABEL[place]}</Chip>
          {live && <Chip bg="#FDECEA" ink="#9B2A20">Live now</Chip>}
        </p>
        {!live && (
          <p className="rounded-xl border border-[#E2E8E6] bg-white px-4 py-3 text-ink-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
            {endedForMe && ws.session.status === "LIVE"
              ? "Your tutor has finished this session for you. Here is what you did."
              : finished
                ? "This session has finished. Here is what you did."
                : `This session starts at ${startText}. Here is your plan.`}
          </p>
        )}
      </header>

      {/* WF-6: the register says Absent. Tell them, and link the catch-up once it is made (when a live session ends). */}
      {ws.absence && (
        <p data-testid="marked-absent" className="rounded-xl border border-[#F2C4BF] bg-[#FDECEA] px-4 py-3 text-[#8A2F28] dark:border-red-800 dark:bg-red-900/30 dark:text-red-200">
          Your tutor has marked you absent from this session.{" "}
          {ws.absence.catchUpId ? (
            <Link href={`/dashboard/student/catchups/${ws.absence.catchUpId}`} className="font-semibold underline underline-offset-4">
              Open your catch-up work
            </Link>
          ) : live ? (
            "If you are here, tell your tutor."
          ) : null}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-xl border border-[#F2C4BF] bg-[#FDECEA] px-4 py-3 text-[#8A2F28] dark:border-red-800 dark:bg-red-900/30 dark:text-red-200">
          {error}
        </p>
      )}

      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="now-title" className="flex flex-col gap-4 rounded-card-student border-2 border-role-student bg-white p-6 dark:border-teal-400 dark:bg-gray-800">
            <h2 id="now-title" className="font-mono text-xs uppercase tracking-[0.06em] text-[#0E6E78] dark:text-teal-300">
              Now
            </h2>
            {current ? (
              <div data-testid="current-item" className="flex flex-col gap-4">
                <div className="flex items-center gap-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#F0F9F8] text-[#0E6E78] dark:bg-teal-900/40 dark:text-teal-200" aria-hidden="true">
                    {(() => {
                      const Icon = KIND[current.kind].Icon;
                      return <Icon className="h-7 w-7" />;
                    })()}
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <p className="text-[22px] font-semibold text-ink dark:text-white">{KIND[current.kind].label}</p>
                    <p className="font-read text-lg text-ink-2 dark:text-gray-200">
                      {current.exerciseTitle ?? current.title}
                      {!young && ` · about ${current.plannedMinutes} minutes`}
                    </p>
                  </div>
                </div>
                {current.lessonId && (
                  <Link
                    href={`/dashboard/student/lessons/${current.lessonId}?item=${current.id}`}
                    className="inline-flex min-h-11 items-center gap-2 self-start font-semibold text-[#0E6E78] underline underline-offset-2 dark:text-teal-300"
                  >
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                    Learn the lesson
                  </Link>
                )}
                {current.kind === "TUTOR_LED" ? (
                  <p className="font-read text-lg text-ink-2 dark:text-gray-200">Your tutor will come and work with you. Get your things ready.</p>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {current.kind === "COMPUTER" && current.exerciseId && (
                      <Link
                        href={`/dashboard/student/exercises/${current.exerciseId}?enrollment=${ws.enrollmentId}`}
                        aria-disabled={!live}
                        data-primary
                        className={`${PRIMARY} ${live ? "" : "pointer-events-none opacity-50"}`}
                      >
                        <Play className="h-5 w-5" aria-hidden="true" />
                        {current.status === "IN_PROGRESS" ? "Keep going" : "Start practice"}
                      </Link>
                    )}
                    {current.status === "TODO" && !(current.kind === "COMPUTER" && current.exerciseId) && (
                      <button type="button" data-primary disabled={!live || busy} onClick={() => setStatus(current, "IN_PROGRESS")} className={PRIMARY}>
                        <Play className="h-5 w-5" aria-hidden="true" />
                        Start
                      </button>
                    )}
                    {/* Practice with an exercise finishes itself when it is handed in (WF-7); the server refuses "finished" without it. */}
                    {!(current.kind === "COMPUTER" && current.exerciseId) && (
                      <button type="button" disabled={!live || busy} onClick={() => setStatus(current, "DONE")} className={SECONDARY}>
                        <Check className="h-5 w-5" aria-hidden="true" />
                        I&apos;ve finished
                      </button>
                    )}
                  </div>
                )}
                {current.kind === "WRITTEN" && (
                  <div className="flex flex-col gap-3">
                    <p className="font-read text-ink-2 dark:text-gray-200">
                      Write your answers on paper. When you finish, take a photo of your page and send it, or give your paper to your tutor.
                    </p>
                    {live && <PaperUpload enrollmentId={ws.enrollmentId} planItemId={current.id} label="Photo of my written work" forStudent />}
                  </div>
                )}
              </div>
            ) : (
              <p className="font-read text-xl text-ink dark:text-white">{ws.items.length ? "All done. Great work!" : "Your tutor is getting your plan ready."}</p>
            )}
          </section>

          <section aria-labelledby="help-title" className="flex flex-col gap-3 rounded-card-student border border-[#E2E8E6] bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
            <h2 id="help-title" className="text-[17px] font-semibold text-ink dark:text-white">Stuck?</h2>
            {ws.openHelpRequest ? (
              <div className="flex flex-col gap-2">
                <p role="status" className="font-read text-lg text-ink dark:text-gray-100">{young ? helpOpenText("tier1") : (HELP_STATUS[ws.openHelpRequest.status] ?? "Help is on the way.")}</p>
                {ws.openHelpRequest.responseText && (
                  <p className="rounded-xl bg-[#F0F9F8] px-4 py-3 font-read text-lg text-[#0E4F56] dark:bg-teal-900/30 dark:text-teal-100">
                    <span className="font-semibold">Your tutor says:</span> {ws.openHelpRequest.responseText}
                  </p>
                )}
                <Link href={`/dashboard/student/help/${ws.openHelpRequest.id}`} className="inline-flex min-h-11 items-center self-start font-semibold text-[#0E6E78] underline underline-offset-2 dark:text-teal-300">
                  See your request
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="young-hide flex flex-col gap-2">
                  <label htmlFor="help-text" className="text-[15px] text-ink-2 dark:text-gray-200">What do you need help with? (optional)</label>
                  <input
                    id="help-text"
                    value={helpText}
                    maxLength={300}
                    onChange={(e) => setHelpText(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-[#E2E8E6] bg-white px-3 py-2 font-read text-lg text-ink dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  data-primary
                  disabled={!live || busy}
                  onClick={askForHelp}
                  className={`${BIG} self-start border-2 border-[#E5484D] bg-white text-[#C2362B] hover:bg-[#FDECEA] dark:bg-gray-800 dark:text-red-300`}
                >
                  <Hand className="h-5 w-5" aria-hidden="true" />
                  I need help
                </button>
              </div>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-5" aria-label="Plan and joining">
          {online && !finished && (
            <PanelCard title="Join online">
              {live && joinUrl ? (
                <a href={joinUrl} target="_blank" rel="noopener noreferrer" className={PRIMARY}>
                  <MonitorPlay className="h-5 w-5" aria-hidden="true" />
                  Join the online lesson
                </a>
              ) : (
                <p className="text-sm text-ink-2 dark:text-gray-300">
                  {live ? "Your tutor will share the link." : `The Join button appears here when the lesson starts at ${startText}.`}
                </p>
              )}
              <DeviceCheck />
            </PanelCard>
          )}
          <PanelCard title="Today's plan">
            {ws.items.length === 0 ? (
              <p className="text-sm text-ink-2 dark:text-gray-300">No steps yet.</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {ws.items.map((i) => {
                  const now = i.id === ws.currentItemId;
                  const done = i.status === "DONE";
                  const k = KIND[i.kind];
                  return (
                    <li
                      key={i.id}
                      data-testid="workspace-item"
                      aria-current={now ? "step" : undefined}
                      className={`grid grid-cols-[32px_minmax(0,1fr)] items-center gap-3 rounded-xl border-2 px-3 py-2.5 ${
                        now ? "border-role-student bg-[#F0F9F8] dark:border-teal-400 dark:bg-teal-950/40" : "border-[#EEF2F1] dark:border-gray-700"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full ${
                          done ? "bg-[#2E7D4F] text-white" : now ? "bg-role-student text-white" : "bg-[#EEF2F1] text-ink-3 dark:bg-gray-700 dark:text-gray-300"
                        }`}
                        aria-hidden="true"
                      >
                        {done ? <Check className="h-4 w-4" /> : now ? <Play className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className={`font-read text-[15px] font-medium ${i.status === "SKIPPED" ? "text-ink-3 line-through dark:text-gray-400" : "text-ink dark:text-white"}`}>
                          {i.exerciseTitle ?? i.title}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-ink-2 dark:text-gray-300">
                          <k.Icon className="h-3 w-3" aria-hidden="true" />
                          {k.label}
                          {(DONE_MARK[i.status] || !young) && ` · ${DONE_MARK[i.status] || `${i.plannedMinutes} min`}`}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </PanelCard>
        </aside>
      </div>
    </div>
  );
}

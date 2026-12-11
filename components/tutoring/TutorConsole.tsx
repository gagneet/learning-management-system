"use client";
// @featuretrace:tutoring-console — Tutor console: who needs you now, the room at a glance, every student as a tile (all, or In room / Online), focus panel.
// @featuretrace:lesson-plans — Focus panel: "Plan" opens the lesson plan of each level lesson in the student's plan (LessonPlanButton); the work record names "Opened the lesson" and "Finished Try one" (LP-3).
// @featuretrace:help-request — Focus panel: one-tap help steps + quick reply + link to the request's detail page.
// @featuretrace:visible-polls — AUD-performance-3: the 15 s live refresh skips while the tab is hidden (everyVisible).
// Layer: frontend
// Data flow: console page props → POST visits, PATCH help-requests, POST tutor-notes, PUT session status, POST reopen,
//            POST sessions/[sessionId]/attendance (one-tap presence, Mark late) → router.refresh (centre-scoped)
// Related: lib/tutoring/console.ts
//          components/tutoring/ConsoleParts.tsx
//          app/dashboard/tutor/sessions/[id]/live/page.tsx
//          components/tutoring/PlanEditor.tsx
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PlanItemStatus, SessionMode, SessionStatus } from "@prisma/client";
import { Armchair, Check, CheckCircle2, ClipboardCheck, HelpCircle, LayoutGrid, Printer, Video, X, type LucideIcon } from "lucide-react";
import PlanEditor, { type StudentPlanView } from "@/components/tutoring/PlanEditor";
import LessonPlanButton from "@/components/curriculum/LessonPlanButton";
import {
  groupByLocation,
  LOCATION_LABEL,
  NEED_LABEL,
  needsYouNow,
  PRESENCE_LABEL,
  presenceChoices,
  presenceRecord,
  type ConsoleLocation,
  type NeedState,
  type Presence,
} from "@/lib/tutoring/console";
import { EFFECTIVE_GROUP_SIZE, GROUP_SIZE_WARNING_TEXT, groupSizeWarnings } from "@/lib/tutoring/capacity";
import { currentPlanItem } from "@/lib/tutoring/plan-item";
import { everyVisible } from "@/lib/visible-interval";
import PaperMarkForm, { type PaperView } from "@/components/tutoring/PaperMarkForm";
import PaperUpload from "@/components/tutoring/PaperUpload";
import HelpRequestActions from "@/components/help/HelpRequestActions";
import { helpActions } from "@/lib/help-requests";
import { Banner, FormMessage } from "@/components/ui/Banner";
import { Segmented } from "@/components/ui/Segmented";
import { NEED_STATES } from "@/lib/design/tokens";
import { STAR_REASONS } from "@/lib/rewards/stars";
import { formatInZone } from "@/lib/academic/timezone";
import type { StarReason } from "@prisma/client";
import { ConsoleTileButton, initials, KIND, NeedsYouNow, RoomAtAGlance, type ConsoleTile } from "./ConsoleParts";

export type { ConsoleTile } from "./ConsoleParts";

export interface ConsoleFocus {
  plan: StudentPlanView;
  /** LP-2: level lessons in this plan that have a lesson plan. */
  lessonPlans?: { lessonId: string; title: string }[];
  workRecord: { id: string; type: string; at: string }[];
  paper: PaperView[];
}

export interface ConsoleSession {
  id: string;
  title: string;
  status: SessionStatus;
  /** In room / Online / Hybrid: which one-tap presence choices the focus panel offers (WF-6). */
  mode: SessionMode;
  /** "4:00 – 5:30 PM · Room 2 + Online" (centre timezone, from the server). */
  timesLabel: string;
  /** The centre's IANA zone, for the work record's clock times. */
  timeZone: string;
  /** Minutes since the start while LIVE, else null. */
  liveMinutes: number | null;
  /** The tutor's video page (in-built call) or the external meeting link; null when the session has neither. */
  videoHref: string | null;
  /** WF-3c: the server allows "Reopen session" now; `until` (ISO) ends the tutor's window, null = no limit (a leader). */
  reopen?: { until: string | null } | null;
}

interface Props {
  session: ConsoleSession;
  tiles: ConsoleTile[];
  focusId: string | null;
  focus: ConsoleFocus | null;
}

type View = "all" | "split";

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
  LESSON_OPENED: "Opened the lesson",
  LESSON_TRY_DONE: "Finished Try one",
};
const GROUP_ICON: Record<ConsoleLocation, LucideIcon> = { room: Armchair, online: Video, unknown: HelpCircle };
const STATUS_CHIP: Record<SessionStatus, { label: string; cls: string }> = {
  LIVE: { label: "LIVE", cls: "bg-[#FDECEA] text-[#C2362B] dark:bg-red-950/50 dark:text-red-200" },
  SCHEDULED: { label: "Scheduled", cls: "bg-[#EAF0FA] text-[#1E4A94] dark:bg-blue-950/50 dark:text-blue-200" },
  COMPLETED: { label: "Ended", cls: "bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200" },
  CANCELLED: { label: "Cancelled", cls: "bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200" },
};
const FOCUS_BOX: Record<NeedState, string> = {
  help: "bg-[#FDECEA] dark:bg-red-950/40",
  idle: "bg-[#FDF1E6] dark:bg-orange-950/30",
  stuck: "bg-[#FCF5DD] dark:bg-amber-950/30",
  waiting: "bg-[#EAF0FA] dark:bg-blue-950/30",
  on_track: "bg-[#E9F5EE] dark:bg-green-950/30",
  away: "bg-[#F3F0F7] dark:bg-gray-700",
  done: "bg-[#F5F4F1] dark:bg-gray-700",
};
const FOCUS_INK: Record<NeedState, string> = {
  help: "text-[#C2362B] dark:text-red-200",
  idle: "text-[#A8521A] dark:text-orange-200",
  stuck: "text-[#6B4E05] dark:text-amber-200",
  waiting: "text-[#1E4A94] dark:text-blue-200",
  on_track: "text-[#276B43] dark:text-green-200",
  away: "text-[#4E3F66] dark:text-purple-200",
  done: "text-ink-2 dark:text-gray-200",
};
const OUTLINE_BTN =
  "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-line-hover bg-white px-4 text-sm text-ink transition-colors duration-150 ease-out hover:bg-subtle focus:outline-none focus-visible:ring-[3px] focus-visible:ring-role-tutor/40 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-900 dark:text-white dark:hover:bg-gray-700 [@media(pointer:coarse)]:h-11";
const INK_BTN =
  "inline-flex h-10 items-center justify-center whitespace-nowrap rounded-[10px] px-[18px] text-sm font-medium text-white transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-[3px] focus-visible:ring-role-tutor/40 disabled:opacity-50 [@media(pointer:coarse)]:h-11";
const H3 = "text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2 dark:text-gray-300";
const PLAN_DONE: ReadonlySet<PlanItemStatus> = new Set<PlanItemStatus>(["DONE"]);
const REFRESH_MS = 15_000;

function TileGrid({ label, tiles, cols, focusId, onOpen }: { label: string; tiles: ConsoleTile[]; cols: string; focusId: string | null; onOpen: (t: ConsoleTile) => void }) {
  return (
    <ul aria-label={label} className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${cols}`}>
      {tiles.map((t) => (
        <li key={t.enrollmentId}>
          <ConsoleTileButton tile={t} selected={t.enrollmentId === focusId} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}

export default function TutorConsole({ session, tiles, focusId, focus }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [starGiven, setStarGiven] = useState<{ enrollmentId: string; label: string } | null>(null);
  const [view, setView] = useState<View>("all");
  /** "End session for all" asks once: ending closes the session for every student and can't be undone from here. */
  const [confirmEnd, setConfirmEnd] = useState(false);
  /** WF-3a: "End session for [student]" asks once too; holds the enrolment being asked about. */
  const [confirmEndFor, setConfirmEndFor] = useState<string | null>(null);
  const focused = tiles.find((t) => t.enrollmentId === focusId) ?? null;

  // Live view: re-read the server state while the session runs and the tab is visible (AUD-performance-3).
  useEffect(() => {
    if (session.status !== "LIVE") return;
    return everyVisible(() => router.refresh(), REFRESH_MS);
  }, [router, session.status]);

  async function call(url: string, method: string, body: object): Promise<boolean> {
    setBusy(true);
    setError(null);
    // A network failure must not leave every button disabled.
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "That didn't work");
      return res.ok;
    } catch {
      setError("No connection. Check the network and try again.");
      return false;
    } finally {
      setBusy(false);
    }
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
  // Recognise effort (Phase 6): one tap gives the student a tutor star with that reason.
  async function giveStar(reason: StarReason, label: string): Promise<void> {
    if (!focused) return;
    if (await call("/api/v1/tutor-stars", "POST", { studentId: focused.studentId, reason, sessionId: session.id })) {
      setStarGiven({ enrollmentId: focused.enrollmentId, label });
    }
  }
  async function endForStudent(t: ConsoleTile): Promise<void> {
    if (await call(`/api/academic/sessions/${session.id}/students/${t.studentId}/end`, "POST", {})) {
      setConfirmEndFor(null);
      router.refresh();
    }
  }
  /** WF-3c: reopen the session (no student) or one student's part. */
  async function reopen(studentId?: string): Promise<void> {
    if (await call(`/api/academic/sessions/${session.id}/reopen`, "POST", studentId ? { studentId } : {})) router.refresh();
  }
  const until = (r: { until: string | null }): string => (r.until ? ` (until ${formatInZone(r.until, session.timeZone, "time")})` : "");
  /** WF-6: one tap writes the register (the register route keeps its catch-up rules and audit). */
  async function mark(t: ConsoleTile, record: { status: string; location?: string | null }): Promise<void> {
    if (await call(`/api/academic/sessions/${session.id}/attendance`, "POST", { attendance: [{ studentId: t.studentId, ...record }] })) router.refresh();
  }
  async function setStatus(status: SessionStatus): Promise<void> {
    if (await call(`/api/academic/sessions/${session.id}`, "PUT", { status })) router.refresh();
  }

  const counts = tiles.reduce<Partial<Record<NeedState, number>>>((acc, t) => ({ ...acc, [t.state]: (acc[t.state] ?? 0) + 1 }), {});
  const chip = STATUS_CHIP[session.status];
  const oversize = groupSizeWarnings(tiles.length)[0];
  /** WF-6: marked absent, then seen working in the session. */
  const arrivals = tiles.filter((t) => t.arrived);
  const cols = focused ? "xl:grid-cols-3" : view === "all" ? "lg:grid-cols-3 xl:grid-cols-5" : "lg:grid-cols-3 xl:grid-cols-4";
  // WF-3a: students whose session the tutor has ended leave the working groups for a "Finished" group at the end.
  const working = tiles.filter((t) => !t.endedAt);
  const finished = tiles.filter((t) => t.endedAt);
  const groups = [
    ...(view === "all"
      ? working.length
        ? [{ key: "all", Icon: LayoutGrid, title: finished.length ? "Still working" : "All students", sub: " · sorted by need", label: "Students by need", tiles: working }]
        : []
      : groupByLocation(working).map((g) => ({
          key: g.location,
          Icon: GROUP_ICON[g.location],
          title: g.title,
          sub: ` · ${g.tiles.length} student${g.tiles.length === 1 ? "" : "s"}`,
          label: g.title,
          tiles: g.tiles,
        }))),
    ...(finished.length
      ? [{ key: "finished", Icon: CheckCircle2, title: "Finished", sub: ` · ${finished.length} student${finished.length === 1 ? "" : "s"}`, label: "Finished students", tiles: finished }]
      : []),
  ];

  return (
    <div className="flex flex-col">
      <header className="flex flex-wrap items-center gap-4 border-b border-line bg-white px-4 py-[18px] dark:border-gray-700 dark:bg-gray-800 sm:px-7">
        <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${chip.cls}`}>
              {session.status === "LIVE" && <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-[#C2362B]" />}
              {chip.label}
              {session.liveMinutes !== null && ` · ${session.liveMinutes} min`}
            </span>
            <span className="font-mono text-xs text-ink-3 dark:text-gray-400">{session.timesLabel}</span>
          </div>
          <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.01em] text-ink dark:text-white">{session.title}</h1>
          {/* WF-8: "3 on track" only means something while the session runs. */}
          {session.status === "LIVE" && (
            <p className="sr-only" aria-live="polite">
              {(Object.keys(NEED_LABEL) as NeedState[])
                .filter((s) => counts[s])
                .map((s) => `${counts[s]} ${NEED_LABEL[s].toLowerCase()}`)
                .join(" · ") || "No students"}
            </p>
          )}
        </div>
        <Segmented<View>
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: "all", label: "All students" },
            { value: "split", label: "In room / Online" },
          ]}
        />
        <Link href={`/dashboard/tutor/sessions/${session.id}/labels`} className={OUTLINE_BTN}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          Paper labels
        </Link>
        {session.status !== "SCHEDULED" && session.status !== "CANCELLED" && (
          <Link href={`/dashboard/tutor/attendance/${session.id}`} className={OUTLINE_BTN}>
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            Register
          </Link>
        )}
        {session.status === "SCHEDULED" && (
          <button type="button" disabled={busy} onClick={() => setStatus("LIVE")} className={`${INK_BTN} bg-role-tutor hover:bg-[#2A58A6]`}>
            Start session
          </button>
        )}
        {session.status === "LIVE" && !confirmEnd && (
          <button type="button" disabled={busy} onClick={() => setConfirmEnd(true)} className={`${INK_BTN} bg-ink hover:bg-[#2A3442] dark:bg-gray-600 dark:hover:bg-gray-500`}>
            End session for all
          </button>
        )}
        {session.status === "LIVE" && confirmEnd && (
          <span role="group" aria-label="End this session for everyone?" className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-ink dark:text-white">{finished.length ? "End for everyone still working?" : "End for everyone?"}</span>
            <button type="button" autoFocus disabled={busy} onClick={() => setConfirmEnd(false)} className={OUTLINE_BTN}>
              Keep going
            </button>
            <button type="button" disabled={busy} onClick={() => setStatus("COMPLETED").then(() => setConfirmEnd(false))} className={`${INK_BTN} bg-[#C2362B] hover:bg-[#9B2A20]`}>
              Yes, end session
            </button>
          </span>
        )}
      </header>

      {oversize && (
        <Banner tone="warning" testId="group-size-warning" title={`${tiles.length} students with one tutor.`} className="rounded-none border-x-0 border-t-0 px-4 sm:px-7">
          Above the {EFFECTIVE_GROUP_SIZE} recommended. {GROUP_SIZE_WARNING_TEXT[oversize]}
        </Banner>
      )}

      {arrivals.length > 0 && (
        <Banner
          tone="warning"
          testId="arrived-after-absent"
          title={`${arrivals.map((t) => t.studentName).join(", ")} ${arrivals.length === 1 ? "was" : "were"} marked absent but ${arrivals.length === 1 ? "is" : "are"} working.`}
          className="rounded-none border-x-0 border-t-0 px-4 sm:px-7"
          action={
            <span className="flex flex-wrap items-center gap-3">
              {arrivals.map((t) => (
                <button key={t.enrollmentId} type="button" disabled={busy} onClick={() => void mark(t, { status: "LATE" })} className="font-semibold underline underline-offset-4 disabled:opacity-50">
                  Mark {t.studentName.split(" ")[0]} late
                </button>
              ))}
              <Link href={`/dashboard/tutor/attendance/${session.id}`}>Register</Link>
            </span>
          }
        >
          Marking Late or Present withdraws the catch-up made for the absence, unless they have started it.
        </Banner>
      )}

      {session.status === "COMPLETED" && (
        <Banner
          tone="info"
          testId="session-ended"
          title="This session has ended."
          className="rounded-none border-x-0 border-t-0 px-4 sm:px-7"
          action={
            <span className="flex flex-wrap items-center gap-3">
              {session.reopen && (
                <button type="button" disabled={busy} onClick={() => reopen()} data-testid="reopen-session" className="font-semibold underline">
                  Reopen session{until(session.reopen)}
                </button>
              )}
              <Link href={`/dashboard/tutor/attendance/${session.id}`}>Wrap up</Link>
            </span>
          }
        >
          Students can no longer join or ask for help. Next: the wrap-up (register, what happens next, a note for the family), then any paper work to mark.
        </Banner>
      )}

      <FormMessage className="px-4 pt-4 sm:px-7">{error}</FormMessage>

      <div className="grid gap-5 px-4 pt-5 sm:px-7 lg:grid-cols-[minmax(0,1fr)_300px]">
        <NeedsYouNow tiles={needsYouNow(tiles)} videoHref={session.videoHref} onOpen={openFocus} />
        <RoomAtAGlance tiles={tiles} />
      </div>

      <div className={`grid items-start gap-5 px-4 pb-8 pt-5 sm:px-7 ${focused ? "xl:grid-cols-[minmax(0,1fr)_380px]" : ""}`}>
        <div className="flex min-w-0 flex-col gap-5">
          {tiles.length === 0 && <p className="text-sm text-ink-3 dark:text-gray-400">No students in this session yet.</p>}
          {tiles.length > 0 &&
            groups.map((g) => (
              <section key={g.key} aria-labelledby={`group-${g.key}`} className="flex flex-col gap-3">
                <h2 id={`group-${g.key}`} className="flex items-center gap-2 text-[13px] text-ink-2 dark:text-gray-300">
                  <g.Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="text-sm font-semibold text-ink dark:text-white">{g.title}</span>
                  {g.sub}
                </h2>
                <TileGrid label={g.label} tiles={g.tiles} cols={cols} focusId={focusId} onOpen={openFocus} />
              </section>
            ))}
        </div>

        {focused && focus && (
          <section
            aria-label={`Focus on ${focused.studentName}`}
            className="order-first flex flex-col gap-4 rounded-card border border-line bg-white p-5 dark:border-gray-700 dark:bg-gray-800 xl:sticky xl:top-5 xl:order-none"
          >
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-subtle font-medium text-ink dark:bg-gray-700 dark:text-white">
                {initials(focused.studentName)}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <h2 className="text-[17px] font-semibold text-ink dark:text-white">{focused.studentName}</h2>
                <p className="text-xs text-ink-3 dark:text-gray-400">
                  {[LOCATION_LABEL[focused.location], focused.lessonTitle, `${focused.activeMinutes} min active`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => router.push("?", { scroll: false })}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-line text-ink-2 hover:bg-subtle focus:outline-none focus-visible:ring-[3px] focus-visible:ring-role-tutor/40 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className={`rounded-xl px-3.5 py-3 text-[13px] leading-relaxed text-ink dark:text-gray-100 ${FOCUS_BOX[focused.state]}`}>
              <strong className={`font-semibold ${FOCUS_INK[focused.state]}`}>{NEED_STATES[focused.state].label}</strong>
              {" · "}
              {focused.help ? (
                <>
                  asked{focused.help.message ? <>: <span className="font-read">“{focused.help.message}”</span></> : " for help"}{" "}
                  <Link href={`/dashboard/tutor/help/${focused.help.id}`} className="font-semibold underline underline-offset-4">
                    Details
                  </Link>
                </>
              ) : (
                <>
                  {focused.reason.toLowerCase()}
                  {focused.minutesOnItem !== null && `, ${focused.minutesOnItem} min on current item`}
                </>
              )}
            </div>

            {/* WF-6: one-tap presence writes the register; the register page stays for corrections. */}
            {session.status === "LIVE" && (
              <PresenceControl tile={focused} mode={session.mode} busy={busy} onMark={(p) => void mark(focused, presenceRecord(p))} />
            )}

            {/* WF-3a: end this student's part while the others keep working. */}
            {session.status === "LIVE" &&
              (focused.endedAt ? (
                <div className="flex flex-wrap items-center gap-2">
                  <p data-testid="ended-for-student" className="text-[13px] text-ink-2 dark:text-gray-300">
                    Session ended for {focused.studentName.split(" ")[0]} at {formatInZone(focused.endedAt, session.timeZone, "time")}.
                  </p>
                  {focused.reopen && (
                    <button type="button" disabled={busy} onClick={() => reopen(focused.studentId)} data-testid="reopen-student" className={OUTLINE_BTN}>
                      Reopen for {focused.studentName.split(" ")[0]}
                      {until(focused.reopen)}
                    </button>
                  )}
                </div>
              ) : confirmEndFor === focused.enrollmentId ? (
                <div role="group" aria-label={`End the session for ${focused.studentName}?`} className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-medium text-ink dark:text-white">
                    End for {focused.studentName.split(" ")[0]}? They can&apos;t start work or ask for help after this.
                  </span>
                  <button type="button" autoFocus disabled={busy} onClick={() => setConfirmEndFor(null)} className={OUTLINE_BTN}>
                    Keep going
                  </button>
                  <button type="button" disabled={busy} onClick={() => endForStudent(focused)} className={`${INK_BTN} bg-[#C2362B] hover:bg-[#9B2A20]`}>
                    Yes, end for {focused.studentName.split(" ")[0]}
                  </button>
                </div>
              ) : (
                <button type="button" disabled={busy} onClick={() => setConfirmEndFor(focused.enrollmentId)} className={`${OUTLINE_BTN} self-start`}>
                  End session for {focused.studentName.split(" ")[0]}
                </button>
              ))}

            {(focused.help || (focused.location === "online" && session.videoHref)) && (
              <div className="flex flex-col gap-3">
                {focused.location === "online" && session.videoHref && (
                  <a
                    href={session.videoHref}
                    {...(/^https?:\/\//.test(session.videoHref) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={`${OUTLINE_BTN} h-11 self-start`}
                  >
                    <Video className="h-4 w-4" aria-hidden="true" />
                    Join video
                  </a>
                )}
                {/* Only staff reach the console, and staff all share the same steps. */}
                {focused.help && (
                  <HelpRequestActions key={focused.help.id} id={focused.help.id} actions={helpActions(focused.help.status, "TEACHER")} canReply idPrefix="console-help" />
                )}
              </div>
            )}

            <div className="flex flex-col gap-2">
              <h3 className={H3}>Today&apos;s plan</h3>
              {focus.lessonPlans?.map((l) => (
                // A <div>, not a <p>: LessonPlanButton renders a <dialog>, which the HTML parser moves out of a <p>,
                // so the server HTML and the client tree differ and React re-renders the panel (losing a chosen photo).
                <div key={l.lessonId} className="flex items-center gap-2 text-[13px] text-ink-2 dark:text-gray-300">
                  <LessonPlanButton lessonId={l.lessonId} lessonTitle={l.title} />
                  <span className="min-w-0 truncate">{l.title}</span>
                </div>
              ))}
              {focus.plan.items.length === 0 ? (
                <p className="text-sm text-ink-3 dark:text-gray-400">No plan for this session yet.</p>
              ) : (
                <PlanChecklist items={focus.plan.items} />
              )}
              <details className="text-sm">
                <summary className="cursor-pointer rounded-lg py-1 font-medium text-[var(--role-ink,#1E4A94)] dark:text-blue-300">Edit plan</summary>
                <div className="mt-2">
                  <PlanEditor plans={[focus.plan]} />
                </div>
              </details>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className={H3}>Recognise effort</h3>
              <div className="flex flex-wrap gap-1.5">
                {STAR_REASONS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    disabled={busy}
                    onClick={() => void giveStar(r.value, r.label)}
                    className="h-[30px] rounded-full border border-[#EBD9A4] bg-[#FFF8E1] px-3 text-xs font-medium text-[#6B4E05] [@media(pointer:coarse)]:h-11 disabled:opacity-60 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              {starGiven?.enrollmentId === focused.enrollmentId && (
                <FormMessage tone="done" size="xs">
                  Star given: {starGiven.label}. {focused.studentName.split(" ")[0]} will see it straight away.
                </FormMessage>
              )}
            </div>

            <form onSubmit={addNote} className="flex flex-col gap-2">
              <h3 className={H3}>
                <label htmlFor="focus-note">Note</label>
              </h3>
              <textarea
                id="focus-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Private note for this student's record"
                maxLength={1000}
                rows={3}
                className="min-h-[70px] resize-y rounded-[10px] border border-line-hover px-3 py-2.5 text-[13px] text-ink dark:border-gray-600 dark:bg-gray-900 dark:text-white"
              />
              <button type="submit" disabled={busy || !note.trim()} className={`${OUTLINE_BTN} self-start`}>
                Add note
              </button>
            </form>

            <div className="flex flex-col gap-2">
              <h3 className={H3}>Paper work</h3>
              {focus.paper.map((p) => (
                <PaperMarkForm key={p.id} paper={p} timeZone={session.timeZone} />
              ))}
              <PaperUpload enrollmentId={focused.enrollmentId} label={`Photo of ${focused.studentName}'s paper work`} />
            </div>

            <div className="flex flex-col gap-2">
              <h3 className={H3}>Work record</h3>
              {focus.workRecord.length ? (
                <ol className="space-y-1 text-sm text-ink-2 dark:text-gray-200">
                  {focus.workRecord.map((w) => (
                    <li key={w.id}>
                      <time dateTime={w.at} className="mr-2 font-mono text-xs text-ink-3 dark:text-gray-400">
                        {formatInZone(w.at, session.timeZone, "time")}
                      </time>
                      {EVENT[w.type] ?? w.type}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-ink-3 dark:text-gray-400">Nothing recorded yet this session.</p>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

/** Read-only checklist of the student's plan: done ticked, the current item tinted, skipped struck through. */
function PlanChecklist({ items }: { items: StudentPlanView["items"] }) {
  const current = currentPlanItem(items);
  return (
    <ol className="flex flex-col gap-1">
      {[...items]
        .sort((a, b) => a.order - b.order)
        .map((i) => {
          const done = PLAN_DONE.has(i.status);
          const isCurrent = i.id === current?.id;
          const kind = KIND[i.kind];
          return (
            <li
              key={i.id}
              aria-current={isCurrent ? "step" : undefined}
              className={`flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13px] ${isCurrent ? "bg-[#EAF0FA] dark:bg-blue-950/40" : ""}`}
            >
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-white ${
                  done ? "border-[#2E7D4F] bg-[#2E7D4F]" : isCurrent ? "border-role-tutor bg-white dark:bg-gray-800" : "border-line-hover bg-white dark:border-gray-500 dark:bg-gray-800"
                }`}
              >
                {done && <Check className="h-3 w-3" />}
              </span>
              <span className={`flex-1 ${i.status === "SKIPPED" ? "text-ink-3 line-through dark:text-gray-400" : "text-ink dark:text-white"}`}>
                {i.title}
                <span className="sr-only">{done ? " (done)" : i.status === "SKIPPED" ? " (skipped)" : isCurrent ? " (now)" : ""}</span>
              </span>
              {i.saysFinished && (
                <span data-testid="says-finished" title="Marked finished by the student, no photo yet" className="rounded-full bg-[#FCF5DD] px-2 py-0.5 text-[11px] font-medium text-[#6B4E05] dark:bg-amber-950/50 dark:text-amber-200">
                  Says finished<span className="sr-only">: no photo of the work yet</span>
                </span>
              )}
              <span className="flex items-center gap-1 text-[11px] text-ink-3 dark:text-gray-400">
                <kind.Icon className="h-3 w-3" aria-hidden="true" />
                {kind.label}
              </span>
            </li>
          );
        })}
    </ol>
  );
}

/** WF-6: In room / Online / Not here (as the session's mode allows); the register's own word is pressed, a suggestion is outlined. */
function PresenceControl({ tile, mode, busy, onMark }: { tile: ConsoleTile; mode: SessionMode; busy: boolean; onMark: (p: Presence) => void }) {
  const choices = presenceChoices(mode);
  const suggested: Presence | null = tile.suggestPresent ? (choices.find((c) => c === tile.location) ?? choices[0]) : null;
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className={H3}>Here today?</h3>
      <div role="group" aria-label={`Register for ${tile.studentName}`} className="flex flex-wrap gap-1.5">
        {choices.map((p) => {
          const on = tile.presence === p;
          return (
            <button
              key={p}
              type="button"
              aria-pressed={on}
              disabled={busy}
              onClick={() => onMark(p)}
              className={`h-9 rounded-full border px-3.5 text-[13px] font-medium transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-[3px] focus-visible:ring-role-tutor/40 disabled:opacity-50 [@media(pointer:coarse)]:h-11 ${
                on
                  ? p === "absent"
                    ? "border-[#9B2A20] bg-[#9B2A20] text-white"
                    : "border-role-tutor bg-role-tutor text-white"
                  : `bg-white text-ink hover:bg-subtle dark:bg-gray-900 dark:text-white dark:hover:bg-gray-700 ${suggested === p ? "border-2 border-role-tutor" : "border-line-hover dark:border-gray-600"}`
              }`}
            >
              {PRESENCE_LABEL[p]}
            </button>
          );
        })}
      </div>
      {suggested && <p className="text-xs text-ink-2 dark:text-gray-300">Active in the session but not on the register. Suggested: {PRESENCE_LABEL[suggested]}.</p>}
      {tile.presence === "absent" && <p className="text-xs text-ink-2 dark:text-gray-300">If they don&apos;t arrive, their catch-up is made when the session ends.</p>}
    </div>
  );
}

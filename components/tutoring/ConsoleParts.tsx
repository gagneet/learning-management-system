// @featuretrace:tutoring-console — Console view parts (no hooks): student tile, "Needs you now" queue, "Room at a glance".
// Layer: frontend
// Data flow: console page tiles (studentState, studentLocation, waitMinutes, suggestPresent) → TutorConsole → these parts
// Related: lib/tutoring/console.ts
//          components/tutoring/TutorConsole.tsx
//          app/dashboard/tutor/sessions/[id]/live/page.tsx
// Tests: tests/api/tutor-live-console.test.ts
import Link from "next/link";
import type { HelpRequestStatus, PlanItemKind, SessionMode } from "@prisma/client";
import { Armchair, Coffee, HelpCircle, Laptop, PencilLine, User, Video, type LucideIcon } from "lucide-react";
import { NeedChip } from "@/components/ui/NeedChip";
import { clock } from "@/lib/tutoring/my-day";
import { LOCATION_LABEL, NEED_LABEL, roomSummary, type ConsoleLocation, type NeedState, type Presence } from "@/lib/tutoring/console";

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
  /** In room / Online / unknown (lib/tutoring/console.ts studentLocation). */
  location: ConsoleLocation;
  /** Minutes in the current need state (lib/tutoring/console.ts waitMinutes). */
  waitMinutes: number | null;
  planDone: number;
  planTotal: number;
  /** The register's word for this student once marked ("Present", "Absent"…); null or absent = not marked yet. */
  register?: string | null;
  /** Marked Absent but active since (lib/tutoring/console.ts arrivedAfterAbsent). */
  arrived?: boolean;
  /** WF-6: the register read back for one-tap presence (currentPresence); null or absent = not marked. */
  presence?: Presence | null;
  /** WF-14b: what the parent said before the session ("Late ~15 min", "Joining online"); null or absent = nothing. */
  notice?: string | null;
  /** WF-6: active in the session with no register mark (suggestPresent). */
  suggestPresent?: boolean;
  /** WF-3a: when the tutor ended the session for this student (ISO); null or absent = still working. */
  endedAt?: string | null;
  /** WF-3c: the server allows "Reopen for [student]" now; `until` (ISO) ends the tutor's window, null = no limit (a leader). */
  reopen?: { until: string | null } | null;
}

export const KIND: Record<PlanItemKind, { label: string; Icon: LucideIcon }> = {
  COMPUTER: { label: "Computer", Icon: Laptop },
  TUTOR_LED: { label: "With you", Icon: User },
  WRITTEN: { label: "Written", Icon: PencilLine },
};
export const LOCATION_ICON: Record<ConsoleLocation, LucideIcon> = { room: Armchair, online: Video, unknown: HelpCircle };

const TILE_CLS: Record<NeedState, string> = {
  help: "border-[#C2362B] bg-[#FDECEA] dark:border-red-500 dark:bg-red-950/40",
  idle: "border-[#E3A26B] bg-[#FDF1E6] dark:border-orange-500 dark:bg-orange-950/30",
  stuck: "border-[#E2C35E] bg-[#FCF5DD] dark:border-amber-500 dark:bg-amber-950/30",
  waiting: "border-[#A9C0E6] bg-[#EAF0FA] dark:border-blue-500 dark:bg-blue-950/30",
  on_track: "border-[#CFE6D8] bg-white dark:border-green-800 dark:bg-gray-800",
  away: "border-dashed border-[#CFC6DC] bg-[#F3F0F7] dark:border-purple-700 dark:bg-gray-800/60",
  done: "border-[#E3E1DC] bg-[#F5F4F1] dark:border-gray-600 dark:bg-gray-800/60",
};
/** Queue row tint (on-track rows never appear in the queue). */
const ROW_CLS: Record<NeedState, string> = {
  help: "bg-[#FDECEA] dark:bg-red-950/40",
  idle: "bg-[#FDF1E6] dark:bg-orange-950/30",
  stuck: "bg-[#FCF5DD] dark:bg-amber-950/30",
  waiting: "bg-[#EAF0FA] dark:bg-blue-950/30",
  on_track: "bg-[#F5F4F1] dark:bg-gray-700",
  away: "bg-[#F5F4F1] dark:bg-gray-700",
  done: "bg-[#F5F4F1] dark:bg-gray-700",
};
/** State word colour on its tint, ≥ 4.5:1. */
const STATE_INK: Record<NeedState, string> = {
  help: "text-[#C2362B] dark:text-red-200",
  idle: "text-[#A8521A] dark:text-orange-200",
  stuck: "text-[#6B4E05] dark:text-amber-200",
  waiting: "text-[#1E4A94] dark:text-blue-200",
  on_track: "text-[#276B43] dark:text-green-200",
  away: "text-[#4E3F66] dark:text-purple-200",
  done: "text-ink-2 dark:text-gray-300",
};
/** Bar and legend swatches (graphics, 3:1 is enough). */
const SWATCH: Record<NeedState, string> = { help: "#C2362B", idle: "#C0601A", stuck: "#C9970F", waiting: "#1E4A94", on_track: "#2E7D4F", away: "#8E7BAA", done: "#B8BCC4" };
const STATES: NeedState[] = ["help", "idle", "stuck", "waiting", "on_track", "away", "done"];

const CARD = "rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800";
const BTN = "inline-flex h-8 items-center justify-center whitespace-nowrap rounded-lg border border-black/10 bg-white px-3 text-xs font-medium text-ink transition-colors duration-150 ease-out hover:bg-subtle focus:outline-none focus-visible:ring-[3px] focus-visible:ring-role-tutor/40 dark:border-gray-600 dark:bg-gray-900 dark:text-white dark:hover:bg-gray-700 [@media(pointer:coarse)]:h-11";

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function Avatar({ name, size = 30, className = "bg-subtle dark:bg-gray-700" }: { name: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full text-xs font-medium text-ink dark:text-white ${className}`}
      style={{ width: size, height: size }}
    >
      {initials(name)}
    </span>
  );
}

function Where({ location, className = "" }: { location: ConsoleLocation; className?: string }) {
  const Icon = LOCATION_ICON[location];
  return (
    <span className={`flex items-center gap-1 text-[11px] text-ink-2 dark:text-gray-300 ${className}`}>
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      {LOCATION_LABEL[location]}
    </span>
  );
}

export function ConsoleTileButton({ tile: t, selected, onOpen }: { tile: ConsoleTile; selected: boolean; onOpen: (t: ConsoleTile) => void }) {
  const kind = t.current ? KIND[t.current.kind] : { label: "Free time", Icon: Coffee };
  return (
    <button
      type="button"
      data-testid="console-tile"
      aria-pressed={selected}
      onClick={() => onOpen(t)}
      className={`flex h-full w-full flex-col gap-2.5 rounded-[14px] border-2 p-3.5 text-left text-ink transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-[3px] focus-visible:ring-role-tutor/50 dark:text-white ${TILE_CLS[t.state]} ${
        selected ? "ring-[3px] ring-role-tutor" : ""
      }`}
    >
      <span className="flex w-full items-center gap-2">
        <Avatar name={t.studentName} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">{t.studentName}</span>
          <Where location={t.location} />
        </span>
        <span data-testid="tile-state">
          <NeedChip state={t.state} />
        </span>
      </span>
      <span className="flex items-center gap-1.5 text-xs text-ink-2 dark:text-gray-300">
        <kind.Icon className="h-3.5 w-3.5" aria-hidden="true" />
        {kind.label}
      </span>
      <span className="font-read text-[13px] leading-snug">{t.current?.title ?? "Plan finished"}</span>
      {t.planTotal > 0 && (
        <span className="flex w-full gap-[3px]">
          <span className="sr-only">
            {t.planDone} of {t.planTotal} plan items done
          </span>
          {Array.from({ length: t.planTotal }, (_, i) => (
            <span key={i} aria-hidden="true" className={`h-1 flex-1 rounded-sm ${i < t.planDone ? "bg-[#2E7D4F]" : "bg-[#E3E1DC] dark:bg-gray-600"}`} />
          ))}
        </span>
      )}
      <span className="flex w-full justify-between gap-2 font-mono text-[11px] text-ink-2 dark:text-gray-300">
        <span>{t.minutesOnItem !== null ? `${t.minutesOnItem}m on item` : t.reason}</span>
        <span>{t.minutesSinceVisit === null ? "not visited yet" : `visit ${t.minutesSinceVisit}m ago`}</span>
      </span>
      {t.register && (
        <span className={`w-full text-left font-mono text-[11px] ${t.arrived ? "font-semibold text-[#9B2A20] dark:text-red-300" : "text-ink-3 dark:text-gray-400"}`}>
          Register: {t.register}
          {t.arrived && " · has arrived"}
        </span>
      )}
      {t.notice && <span className="w-full text-left font-mono text-[11px] font-semibold text-[#9A4A0C] dark:text-amber-300">Parent: {t.notice}</span>}
      {t.suggestPresent && <span className="w-full text-left font-mono text-[11px] font-semibold text-[#1E4A94] dark:text-blue-300">Here, not on the register</span>}
    </button>
  );
}

/** One action per row: the video call for online students (when the session has one), otherwise go to them (opens focus). */
function QueueAction({ tile, videoHref, onOpen }: { tile: ConsoleTile; videoHref: string | null; onOpen: (t: ConsoleTile) => void }) {
  const who = <span className="sr-only"> for {tile.studentName}</span>;
  if (tile.location === "online" && videoHref) {
    return /^https?:\/\//.test(videoHref) ? (
      <a href={videoHref} target="_blank" rel="noopener noreferrer" className={BTN}>
        Join video{who}
      </a>
    ) : (
      <Link href={videoHref} className={BTN}>
        Join video{who}
      </Link>
    );
  }
  return (
    <button type="button" onClick={() => onOpen(tile)} className={BTN}>
      {tile.location === "room" ? "Go to seat" : "Go to student"}
      {who}
    </button>
  );
}

export function NeedsYouNow({ tiles, videoHref, onOpen }: { tiles: ConsoleTile[]; videoHref: string | null; onOpen: (t: ConsoleTile) => void }) {
  return (
    <section aria-labelledby="needs-you-h" className={`${CARD} px-[18px] py-4`}>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-2.5">
        <h2 id="needs-you-h" className="text-[15px] font-semibold text-ink dark:text-white">Needs you now</h2>
        <span className="text-xs text-ink-3 dark:text-gray-400">longest wait first</span>
      </div>
      {tiles.length === 0 ? (
        <p className="text-sm text-ink-3 dark:text-gray-400">Nobody needs you right now.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {tiles.map((t) => {
            // Whatever its priority, a request's own words beat "Asked for help".
            const message = t.help?.message ? `“${t.help.message}”` : t.reason;
            return (
              <li
                key={t.enrollmentId}
                className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1.5 rounded-xl px-3 py-2.5 xl:grid-cols-[200px_130px_minmax(0,1fr)_auto] ${ROW_CLS[t.state]}`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={t.studentName} className="bg-white dark:bg-gray-800" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-semibold text-ink dark:text-white">{t.studentName}</span>
                    <Where location={t.location} />
                  </span>
                </span>
                <span className={`text-xs font-semibold ${STATE_INK[t.state]}`}>
                  {NEED_LABEL[t.state]} · {t.waitMinutes === null ? "—" : `${t.waitMinutes} min`}
                </span>
                <span className="col-span-2 font-read text-[13px] text-ink dark:text-gray-100 xl:col-span-1">{message}</span>
                <span className="col-span-2 flex xl:col-span-1">
                  <QueueAction tile={t} videoHref={videoHref} onOpen={onOpen} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function RoomAtAGlance({ tiles }: { tiles: ConsoleTile[] }) {
  const s = roomSummary(tiles);
  return (
    <section aria-labelledby="room-h" className={`${CARD} flex flex-col gap-3 px-[18px] py-4`}>
      <h2 id="room-h" className="text-[15px] font-semibold text-ink dark:text-white">Room at a glance</h2>
      <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-md bg-subtle dark:bg-gray-700" aria-hidden="true">
        {STATES.filter((st) => s.counts[st] > 0).map((st) => (
          <span key={st} style={{ flex: s.counts[st], background: SWATCH[st] }} />
        ))}
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[13px] text-ink-2 dark:text-gray-300">
        {STATES.map((st) => (
          <div key={st} className="flex items-center gap-2">
            <dt className="flex items-center gap-2">
              <span aria-hidden="true" className="h-2 w-2 rounded-sm" style={{ background: SWATCH[st] }} />
              {NEED_LABEL[st]}
            </dt>
            <dd className="ml-auto font-semibold text-ink dark:text-white">{s.counts[st]}</dd>
          </div>
        ))}
      </dl>
      <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line-soft pt-2.5 text-xs text-ink-2 dark:border-gray-700 dark:text-gray-300">
        <span className="flex items-center gap-1.5">
          <Armchair className="h-3.5 w-3.5" aria-hidden="true" />
          {s.room} in room
        </span>
        <span className="flex items-center gap-1.5">
          <Video className="h-3.5 w-3.5" aria-hidden="true" />
          {s.online} online
        </span>
        {s.unknown > 0 && (
          <span className="flex items-center gap-1.5">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {s.unknown} location unknown
          </span>
        )}
        <span className="ml-auto">{s.avgWaitMinutes === null ? "Nobody waiting" : `Avg wait ${s.avgWaitMinutes}m`}</span>
      </p>
    </section>
  );
}

/** "4:00 – 5:30 PM · Room 2 + Online" in the centre's zone. */
export function sessionTimesLabel(
  s: { startTime: Date; endTime: Date | null; sessionMode: SessionMode; physicalLocation: string | null },
  timeZone: string,
): string {
  const start = clock(s.startTime, timeZone);
  let when = start;
  if (s.endTime) {
    const end = clock(s.endTime, timeZone);
    const samePeriod = start.slice(-2) === end.slice(-2);
    when = `${samePeriod ? start.slice(0, -3) : start} – ${end}`;
  }
  const room = s.physicalLocation?.trim() || "In room";
  const where = s.sessionMode === "PHYSICAL" ? room : s.sessionMode === "HYBRID" ? `${room} + Online` : "Online";
  return `${when} · ${where}`;
}

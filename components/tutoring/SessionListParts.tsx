// @featuretrace:tutor-session-views — Session presentation shared by the tutor's sessions list, calendar and session page:
//                                     status chip, mode chip, the actions that lead into a session, and the session card.
// Layer: frontend
// Data flow: sessions pages (Session rows, centre timezone) → these parts (no I/O)
// Related: app/dashboard/tutor/sessions/page.tsx
//          app/dashboard/tutor/sessions/[id]/page.tsx
//          lib/tutoring/session-views.ts
//          lib/tutoring/my-day.ts (sessionMode)
import Link from "next/link";
import type { SessionMode, SessionStatus } from "@prisma/client";
import { Armchair, Monitor, Play, Video } from "lucide-react";
import { LinkCard } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { SeatBar } from "@/components/ui/SeatBar";
import { sessionMode } from "@/lib/tutoring/my-day";
import { seatsLabel } from "@/lib/tutoring/session-views";

export const STATUS_CHIP: Record<SessionStatus, { label: string; bg: string; ink: string }> = {
  SCHEDULED: { label: "Scheduled", bg: "#EAF0FA", ink: "#1E4A94" },
  LIVE: { label: "Live now", bg: "#FDECEA", ink: "#9B2A20" },
  COMPLETED: { label: "Completed", bg: "#E9F5EE", ink: "#1F5C39" },
  CANCELLED: { label: "Cancelled", bg: "#F3F1EC", ink: "#4A5260" },
};

export function StatusChip({ status }: { status: SessionStatus }) {
  const c = STATUS_CHIP[status];
  return <Chip bg={c.bg} ink={c.ink}>{c.label}</Chip>;
}

export function ModeChip({ mode, physicalLocation }: { mode: SessionMode; physicalLocation: string | null }) {
  const m = sessionMode(mode, physicalLocation);
  const Icon = m.kind === "online" ? Video : m.kind === "hybrid" ? Monitor : Armchair;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-ink-2 dark:text-gray-300">
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {m.label}
    </span>
  );
}

export const ACTION_PRIMARY =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--role-ink,#1C2430)] px-3.5 text-[13px] font-semibold text-white hover:brightness-110 dark:bg-white dark:text-ink";
export const ACTION_SECONDARY =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] border border-line-hover bg-white px-3.5 text-[13px] font-medium text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white";

export interface SessionRow {
  id: string;
  title: string;
  status: SessionStatus;
  sessionMode: SessionMode;
  physicalLocation: string | null;
  meetingLink: string | null;
  startTime: Date;
  endTime: Date | null;
  duration: number | null;
  maxStudents: number | null;
  studentCount: number;
}

export function sessionMinutes(s: Pick<SessionRow, "startTime" | "endTime" | "duration">): number | null {
  if (s.duration) return s.duration;
  return s.endTime ? Math.round((s.endTime.getTime() - s.startTime.getTime()) / 60_000) : null;
}

/** The ways into a session: online/hybrid → the video room; in-centre → the tutor console; plus the external meeting link. */
export function SessionActions({ s }: { s: SessionRow }) {
  const live = s.status === "LIVE";
  const video = s.sessionMode === "ONLINE" || s.sessionMode === "HYBRID";
  return (
    <>
      {video ? (
        <Link href={`/dashboard/tutor/sessions/${s.id}/video`} className={live ? ACTION_PRIMARY : ACTION_SECONDARY}>
          <Video className="h-4 w-4" aria-hidden="true" />
          {live ? "Live video" : "Start video"}
        </Link>
      ) : (
        <Link href={`/dashboard/tutor/sessions/${s.id}/live`} className={live ? ACTION_PRIMARY : ACTION_SECONDARY}>
          <Play className="h-4 w-4" aria-hidden="true" />
          {live ? "Open console" : "Start session"}
        </Link>
      )}
      {s.sessionMode === "ONLINE" && s.meetingLink && (
        <a href={s.meetingLink} target="_blank" rel="noopener noreferrer" className={ACTION_SECONDARY}>
          Meeting link<span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </>
  );
}

/** One upcoming session: the title is the card's link; date/time, mode, a seat bar; actions stay their own targets. */
export function SessionCard({ s, timeZone }: { s: SessionRow; timeZone: string }) {
  const mins = sessionMinutes(s);
  const when = s.startTime.toLocaleString("en-AU", { timeZone, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  return (
    <LinkCard
      href={`/dashboard/tutor/sessions/${s.id}`}
      title={s.title}
      as="h3"
      description={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-xs text-ink dark:text-gray-100">{when}{mins ? ` · ${mins} min` : ""}</span>
          <ModeChip mode={s.sessionMode} physicalLocation={s.physicalLocation} />
        </span>
      }
      actions={<SessionActions s={s} />}
    >
      <div className="mt-2.5 flex flex-wrap items-center gap-3">
        <StatusChip status={s.status} />
        <SeatBar count={s.studentCount} />
        <span className="text-xs text-ink-2 dark:text-gray-300">{seatsLabel(s.studentCount, s.maxStudents)}</span>
      </div>
    </LinkCard>
  );
}

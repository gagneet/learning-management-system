"use client";
// @featuretrace:tutor-video-tiles — Video session workspace (template E): the video grid on the left; for the tutor, compact
//                                   console tiles on the right (need state, current item, wait, place, time in the call).
// Layer: frontend
// Data flow: video page (Daily token + room, compactTiles snapshot) → MultiStudentVideoGrid (Daily participant times) → tiles
// Related: app/dashboard/tutor/sessions/[id]/video/page.tsx
//          components/video/MultiStudentVideoGrid.tsx
//          lib/tutoring/video-tiles.ts
import { useState } from "react";
import Link from "next/link";
import type { SessionStatus } from "@prisma/client";
import { LayoutGrid } from "lucide-react";
import MultiStudentVideoGrid, { type VideoParticipant } from "@/components/video/MultiStudentVideoGrid";
import { NeedChip } from "@/components/ui/NeedChip";
import { KIND, LOCATION_ICON } from "@/components/tutoring/ConsoleParts";
import { StatusChip, ACTION_PRIMARY } from "@/components/tutoring/SessionListParts";
import { LOCATION_LABEL } from "@/lib/tutoring/console";
import type { CompactTile } from "@/lib/tutoring/video-tiles";

interface Student {
  id: string;
  name: string;
  enrollmentId: string;
}

interface MultiStudentSessionPageProps {
  session: {
    id: string;
    title: string;
    status: SessionStatus;
    /** "Tue 2 Dec · 4:00 pm · 60 min", formatted in the centre's timezone on the server. */
    when: string;
    videoRoomUrl?: string;
    students: Student[];
  };
  videoToken: string;
  isTutor: boolean;
  tutorName: string;
  /** Tutor only: console tiles as of `tilesAsOf` (the full console refreshes live). */
  tiles?: CompactTile[];
  tilesAsOf?: string;
}

const mmss = (seconds: number): string => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export default function MultiStudentSessionPage({ session, videoToken, isTutor, tutorName, tiles, tilesAsOf }: MultiStudentSessionPageProps) {
  // Seconds in the call per student, from Daily participant updates.
  const [inCall, setInCall] = useState<Record<string, number>>({});
  const onParticipantUpdate = (participants: VideoParticipant[]) =>
    setInCall(Object.fromEntries(participants.map((p) => [p.userId, p.sessionTime])));

  if (!session.videoRoomUrl) {
    return (
      <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="max-w-md rounded-card border border-line bg-white px-8 py-8 text-center dark:border-gray-700 dark:bg-gray-800">
          <h1 className="text-xl font-semibold text-ink dark:text-white">Video room not yet created</h1>
          <p className="mt-2 text-sm text-ink-2 dark:text-gray-300">Please wait for the tutor to start the session.</p>
        </div>
      </main>
    );
  }

  const consoleHref = `/dashboard/tutor/sessions/${session.id}/live`;
  const showTiles = isTutor && tiles;

  return (
    <main id="main-content" className="flex flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-white px-4 py-3.5 dark:border-gray-700 dark:bg-gray-800 sm:px-7">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip status={session.status} />
            <span className="font-mono text-xs text-ink-2 dark:text-gray-300">{session.when}</span>
          </div>
          <h1 className="mt-1 truncate text-[22px] font-semibold tracking-[-0.01em] text-ink dark:text-white">{session.title}</h1>
          <p className="text-[13px] text-ink-2 dark:text-gray-300">
            Tutor: {tutorName} · {session.students.length} student{session.students.length === 1 ? "" : "s"}
          </p>
        </div>
        {isTutor && (
          <Link href={consoleHref} className={ACTION_PRIMARY}>
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            Open console
          </Link>
        )}
      </header>

      <div className={`grid flex-1 grid-cols-1 gap-4 p-4 sm:p-6 ${showTiles ? "lg:grid-cols-[minmax(0,1fr)_340px]" : ""}`}>
        <section aria-label="Video" className="flex min-h-[420px] flex-col rounded-card border border-line bg-white p-3 dark:border-gray-700 dark:bg-gray-800 lg:h-[calc(100vh-220px)]">
          <MultiStudentVideoGrid
            sessionId={session.id}
            videoToken={videoToken}
            roomUrl={session.videoRoomUrl}
            isTutor={isTutor}
            students={session.students}
            onParticipantUpdate={onParticipantUpdate}
          />
        </section>

        {showTiles && (
          <section aria-labelledby="tiles-title" className="flex min-h-0 flex-col rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800 lg:h-[calc(100vh-220px)]">
            <div className="flex items-baseline gap-2 border-b border-line-soft px-4 py-3 dark:border-gray-700">
              <h2 id="tiles-title" className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2 dark:text-gray-300">Students</h2>
              {tilesAsOf && <span className="ml-auto font-mono text-[11px] text-ink-3 dark:text-gray-400">as of {tilesAsOf}</span>}
            </div>
            {tiles.length === 0 ? (
              <p className="px-4 py-6 text-sm text-ink-2 dark:text-gray-300">No students in this session yet.</p>
            ) : (
              <ul className="min-h-0 flex-1 overflow-y-auto">
                {tiles.map((t) => {
                  const Where = LOCATION_ICON[t.location];
                  const Kind = t.current ? KIND[t.current.kind].Icon : null;
                  const seconds = inCall[t.studentId];
                  return (
                    <li key={t.enrollmentId} className="border-b border-line-soft px-4 py-3 last:border-b-0 dark:border-gray-700">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`${consoleHref}?focus=${t.enrollmentId}`}
                          className="min-w-0 flex-1 truncate text-sm font-semibold text-ink underline-offset-4 hover:underline dark:text-white"
                        >
                          {t.studentName}
                        </Link>
                        <NeedChip state={t.state} />
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-2 dark:text-gray-300">
                        {Kind && <Kind className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        <span className="truncate">{t.current ? t.current.title : t.reason}</span>
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] text-ink-2 dark:text-gray-300">
                        {t.waitMinutes !== null && t.state !== "on_track" && t.state !== "done" && <span>waiting {t.waitMinutes}m</span>}
                        <span>{t.planDone}/{t.planTotal} done</span>
                        <span className="inline-flex items-center gap-1 font-sans">
                          <Where className="h-3 w-3" aria-hidden="true" />
                          {LOCATION_LABEL[t.location]}
                        </span>
                        {seconds !== undefined && <span>in call {mmss(seconds)}</span>}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="border-t border-line-soft px-4 py-2.5 text-xs text-ink-2 dark:border-gray-700 dark:text-gray-300">
              The console updates every 15 seconds; these tiles update when you reload.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}

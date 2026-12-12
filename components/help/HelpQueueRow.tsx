// @featuretrace:help-queue — One row of the help queue: student and wait, the message, status / priority / where (+ response
// times in the leaders' queue). The whole row is one link.
// Layer: frontend
// Related: components/help/HelpQueue.tsx
//          components/templates/QueueLayout.tsx (queueRowClass)
// Tests: tests/api/help-queue.test.ts
import { formatInZone } from "@/lib/academic/timezone";
import Link from "next/link";
import type { HelpRequestPriority, HelpRequestStatus } from "@prisma/client";
import { queueRowClass } from "@/components/templates/QueueLayout";
import { HELP_STATUS_LABEL, OPEN_HELP_STATUSES } from "@/lib/help-requests";
import { formatDuration } from "@/lib/help-inbox";

/** Five minutes waiting is long in a live session: the wait turns amber (with "long wait" for screen readers). */
export const isLongWait = (ms: number): boolean => ms >= 5 * 60_000;

export interface HelpQueueItem {
  id: string;
  status: HelpRequestStatus;
  priority: HelpRequestPriority;
  message: string | null;
  createdAt: Date;
  student: { name: string };
  session: { title: string };
  exercise: { title: string } | null;
}

const STATUS_CLS: Record<HelpRequestStatus, string> = {
  PENDING: "bg-[#FDECEA] text-[#9B2A20] dark:bg-red-950/50 dark:text-red-200",
  ACKNOWLEDGED: "bg-[#FCF5DD] text-[#6B4E05] dark:bg-amber-950/50 dark:text-amber-200",
  IN_PROGRESS: "bg-[#EAF0FA] text-[#1E4A94] dark:bg-blue-950/50 dark:text-blue-200",
  RESOLVED: "bg-[#E9F5EE] text-[#1F5C39] dark:bg-green-950/50 dark:text-green-200",
  CANCELLED: "bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200",
};

export default function HelpQueueRow({
  r, href, selected, now, tz, times,
}: { r: HelpQueueItem; href: string; selected: boolean; now: Date; tz: string; times?: string }) {
  const open = (OPEN_HELP_STATUSES as readonly string[]).includes(r.status);
  const wait = now.getTime() - r.createdAt.getTime();
  const long = open && isLongWait(wait);
  return (
    <Link href={href} aria-current={selected ? "true" : undefined} className={queueRowClass(selected)}>
      <span className="flex w-full items-center gap-2">
        <strong className="flex-1 text-sm font-semibold text-ink dark:text-white">{r.student.name}</strong>
        {open ? (
          <span className={`font-mono text-[11px] ${long ? "text-amber-800 dark:text-amber-300" : "text-ink-2 dark:text-gray-300"}`}>
            <span className="sr-only">waiting </span>
            {formatDuration(wait)}
            {long && <span className="sr-only"> (long wait)</span>}
          </span>
        ) : (
          <time dateTime={r.createdAt.toISOString()} className="font-mono text-[11px] text-ink-2 dark:text-gray-300">
            {formatInZone(r.createdAt, tz, "dayDateTime")}
          </time>
        )}
      </span>
      <span className="line-clamp-2 text-[13px] text-ink-2 dark:text-gray-300">{r.message || "No message — just asked for help."}</span>
      <span className="flex flex-wrap items-center gap-1.5">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_CLS[r.status]}`}>{HELP_STATUS_LABEL[r.status]}</span>
        <span className="text-[11px] text-ink-2 dark:text-gray-300">
          {r.priority.toLowerCase()} priority · {r.session.title}
          {r.exercise && ` · ${r.exercise.title}`}
        </span>
      </span>
      {times && <span className="text-[11px] text-ink-2 dark:text-gray-300">{times}</span>}
    </Link>
  );
}

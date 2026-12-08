// @featuretrace:session-wrap-up — Wrap-ups skipped on earlier days, listed on Today's Sessions and Today in the centre until they expire.
// Layer: frontend
// Data flow: loadEarlierWrapUps (page) → this card → the session's wrap-up page (centre-scoped)
// Related: lib/tutoring/run-sheet-load.ts, app/dashboard/tutor/my-day/page.tsx, app/dashboard/supervisor/today/page.tsx
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { formatInZone } from "@/lib/academic/timezone";
import type { EarlierWrapUp } from "@/lib/tutoring/run-sheet-load";

export function EarlierWrapUps({ rows, timeZone, showTutor = false }: { rows: EarlierWrapUp[]; timeZone: string; showTutor?: boolean }) {
  if (rows.length === 0) return null;
  return (
    <Card className="flex flex-col gap-2">
      <h2 className="text-[15px] font-semibold text-ink dark:text-white">Wrap-ups outstanding from earlier days</h2>
      <ul className="flex flex-col gap-1 text-sm">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-3">
            <Link href={`/dashboard/tutor/attendance/${r.id}`} className="inline-flex min-h-11 items-center font-medium text-ink underline underline-offset-2 dark:text-white">
              {r.title}, {formatInZone(r.startTime, timeZone, "dayDateTime")}
            </Link>
            <span className="text-ink-2 dark:text-gray-300">
              {showTutor && r.tutorName ? `${r.tutorName} · ` : ""}
              {r.open} student{r.open === 1 ? "" : "s"} · open until {formatInZone(r.deadline, timeZone, "dayDateTime")}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

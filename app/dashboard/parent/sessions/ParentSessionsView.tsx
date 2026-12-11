// @featuretrace:parent-sessions — Parent Sessions page (template B, card rows grouped by day): upcoming with "Absent or late?", past four weeks with attendance.
// Pure view: no data fetching.
// Layer: frontend
// Data flow: page.tsx (Prisma → lib/parent-sessions) → ParentSessionsData props → this view (centre-scoped)
// Related: app/dashboard/parent/sessions/page.tsx
//          lib/parent-sessions.ts
//          components/parent/ReportAbsenceButton.tsx, components/parent/WithdrawAbsenceButton.tsx
//          app/dashboard/parent/sessions/[id]/page.tsx (WF-14: each row links to its session page)
// Tests: tests/api/parent-sessions.test.ts
import { ListPage } from "@/components/templates/ListPage";
import { Chip } from "@/components/ui/Chip";
import Link from "next/link";
import ReportAbsenceButton, { AbsenceReported } from "@/components/parent/ReportAbsenceButton";
import WithdrawAbsenceButton from "@/components/parent/WithdrawAbsenceButton";
import type { DayGroup, SessionRow } from "@/lib/parent-sessions";

export interface ParentSessionsData {
  child: { id: string; first: string };
  upcoming: DayGroup[];
  past: DayGroup[];
}

const H2 = "text-[17px] font-semibold text-ink dark:text-white";
const CARD = "rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800";

function Row({ r, child }: { r: SessionRow; child: ParentSessionsData["child"] }) {
  return (
    <li className="grid grid-cols-[72px_minmax(0,1fr)] items-start gap-x-4 gap-y-2 border-t border-line-soft px-5 py-3.5 first:border-t-0 sm:grid-cols-[88px_minmax(0,1fr)_auto] sm:items-center dark:border-gray-700">
      <span className="font-mono text-[13px] text-ink dark:text-gray-100">{r.time}</span>
      <div className="flex min-w-0 flex-col gap-0.5">
        {/* WF-14: each session opens its own page (attendance, work, notes, report, questions) */}
        <Link href={`/dashboard/parent/sessions/${r.id}`} className="flex min-h-11 items-center text-sm font-medium text-ink underline-offset-4 hover:underline dark:text-white">
          {r.title}
        </Link>
        <span className="text-xs text-ink-2 dark:text-gray-300">
          {r.place} · {r.tutor}
        </span>
      </div>
      <div className="col-start-2 flex items-center sm:col-start-3 sm:justify-end">
        {r.status ? (
          <Chip bg={r.status.bg} ink={r.status.ink}>{r.status.label}</Chip>
        ) : r.canReport ? (
          <span className="flex flex-wrap items-center gap-2">
            <ReportAbsenceButton sessionId={r.id} studentId={child.id} childName={child.first} sessionLabel={r.label} reported={r.reported} notice={r.notice} online={r.online} onlineNote={r.onlineNote} />
            {(r.reported || r.notice) && <WithdrawAbsenceButton sessionId={r.id} studentId={child.id} childName={child.first} notice={r.reported ? null : r.notice} sessionLabel={r.label} />}
          </span>
        ) : r.reported || r.notice ? (
          <AbsenceReported notice={r.reported ? null : r.notice} />
        ) : null}
      </div>
    </li>
  );
}

function Days({ groups, child, label }: { groups: DayGroup[]; child: ParentSessionsData["child"]; label: string }) {
  return (
    <div className="flex flex-col gap-3">
      {groups.map((g) => (
        <section key={g.key} className={CARD} aria-label={`${label}: ${g.day}`}>
          <h3 className="border-b border-line-soft px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-2 dark:border-gray-700 dark:text-gray-300">{g.day}</h3>
          <ul>
            {g.rows.map((r) => (
              <Row key={r.id} r={r} child={child} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function ParentSessionsView({ v }: { v: ParentSessionsData }) {
  return (
    <ListPage audience="student" title="Sessions" description={`${v.child.first}'s upcoming sessions and the past four weeks. Times are in centre time.`}>
      <section className="flex flex-col gap-3" aria-labelledby="upcoming">
        <h2 id="upcoming" className={H2}>Upcoming</h2>
        {v.upcoming.length ? (
          <Days groups={v.upcoming} child={v.child} label="Upcoming" />
        ) : (
          <p className={`${CARD} px-5 py-6 text-sm text-ink-2 dark:text-gray-300`}>No upcoming sessions for {v.child.first}.</p>
        )}
      </section>
      <section className="flex flex-col gap-3" aria-labelledby="past">
        <h2 id="past" className={H2}>Past four weeks</h2>
        {v.past.length ? (
          <Days groups={v.past} child={v.child} label="Past" />
        ) : (
          <p className={`${CARD} px-5 py-6 text-sm text-ink-2 dark:text-gray-300`}>No sessions in the past four weeks.</p>
        )}
      </section>
    </ListPage>
  );
}

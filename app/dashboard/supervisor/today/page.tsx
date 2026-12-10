// @featuretrace:todays-sessions — /dashboard/supervisor/today: Today in the centre. Every tutor's sessions today with room, seats, status and what's
//                                  outstanding (plans, registers, paper); KPI strip for the day. Home stays the centre's period analytics.
// Layer: frontend
// Data flow: auth() (CENTER_ADMIN / CENTER_SUPERVISOR; SUPER_ADMIN picks a centre) → loadTodaysSessions(null, centre) → centreDay / runSheetChecks → table; open help count;
//            loadEarlierUnresolved → "Not started on earlier days" with ResolveSession (WF-5); refreshed every 60 s (centre-scoped)
// Related: lib/tutoring/run-sheet.ts
//          lib/tutoring/run-sheet-load.ts
//          app/dashboard/tutor/my-day/page.tsx (the tutor's own run-sheet)
// @featuretrace:super-admin-scope — OPS-12: a super admin opens Today in the centre for one centre at a time (picker, home centre first).
// @featuretrace:session-wrap-up — Today in the centre: "Wrap-ups outstanding" KPI, a link to each session's wrap-up, earlier days' list.
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OPEN_HELP_STATUSES } from "@/lib/help-requests";
import { loadEarlierUnresolved, loadEarlierWrapUps, loadTodaysSessions } from "@/lib/tutoring/run-sheet-load";
import { EarlierWrapUps } from "@/components/tutoring/EarlierWrapUps";
import { centreDay, neverStarted, runSheetChecks, sheetSummary } from "@/lib/tutoring/run-sheet";
import ResolveSession from "@/components/tutoring/ResolveSession";
import { formatInZone } from "@/lib/academic/timezone";
import { clock, dateEyebrow, sessionStatusLabel } from "@/lib/tutoring/my-day";
import { seatsLabel } from "@/lib/tutoring/session-views";
import { EFFECTIVE_GROUP_SIZE } from "@/lib/tutoring/capacity";
import { DataTable, KpiStrip, PageBody, TD, TH, type Kpi } from "@/components/templates";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { SeatBar } from "@/components/ui/SeatBar";
import { ModeChip, StatusChip } from "@/components/tutoring/SessionListParts";
import { AutoRefresh } from "@/components/AutoRefresh";
import { centreOptions, pickedCentre } from "@/lib/centre-scope";
import CentrePicker from "@/components/CentrePicker";

const ROLES = ["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"];

export default async function TodayInCentrePage({ searchParams }: { searchParams: Promise<{ centreId?: string | string[] }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  // A super admin may have no home centre (the picker falls back to the first centre); everyone else needs theirs.
  if (!ROLES.includes(user.role) || (!user.centerId && user.role !== "SUPER_ADMIN")) redirect("/dashboard");
  // OPS-12: a super admin picks one centre (a run-sheet for every centre is too long to read); everyone else gets their own.
  const centres = await centreOptions(session);
  const asked = (await searchParams).centreId;
  const centreId = pickedCentre(session, typeof asked === "string" ? asked : undefined, centres);
  if (!centreId) redirect("/dashboard");

  const now = new Date();
  const [{ sessions, timeZone }, openHelp, earlier, unresolvedEarlier] = await Promise.all([
    loadTodaysSessions(null, centreId, now),
    prisma.helpRequest.count({ where: { centreId, status: { in: [...OPEN_HELP_STATUSES] } } }),
    loadEarlierWrapUps(null, centreId, now),
    loadEarlierUnresolved(centreId, now),
  ]);
  const day = centreDay(sessions, now);
  const { sessions: n, students } = sheetSummary(sessions);
  const kpis: Kpi[] = [
    { label: "Live now", value: day.live },
    { label: "Tutors working", value: day.tutors },
    { label: "Registers to mark", value: day.registersOpen, trend: day.registersOpen ? "bad" : "none" },
    // WF-3b: sessions ended today whose wrap-up isn't saved (earlier days are listed below the table).
    { label: "Wrap-ups outstanding", value: day.wrapUpsOpen, trend: day.wrapUpsOpen ? "bad" : "none" },
    // WF-5: sessions whose time passed without anyone pressing Start. Their tutor (or you, from the session page) says whether they ran.
    ...(day.unresolved ? [{ label: "Not started, to resolve", value: day.unresolved, trend: "bad" as const }] : []),
    { label: "Students without a plan", value: day.noPlan, trend: day.noPlan ? "bad" : "none" },
    { label: "Reported absent", value: day.absent },
    { label: "Open help requests", value: <Link href="/dashboard/supervisor/help" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2">{openHelp}<span className="sr-only"> open help requests: open the help inbox</span></Link> },
  ];

  return (
    <PageBody gap="gap-5">
      <AutoRefresh everyMs={60_000} />
      <PageHeader
        eyebrow={dateEyebrow(now, timeZone)}
        title="Today in the centre"
        description={n === 0 ? "No sessions today." : `${n} session${n === 1 ? "" : "s"} · ${students} student place${students === 1 ? "" : "s"}`}
      />
      <CentrePicker centres={centres} value={centreId} homeId={user.centerId} />
      <KpiStrip kpis={kpis} />
      {sessions.length === 0 ? (
        <Card><p className="text-sm text-ink-3 dark:text-gray-400">Nothing is timetabled today.</p></Card>
      ) : (
        <DataTable caption="Today's sessions across the centre" minWidth={900}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Time</th>
              <th scope="col" className={TH}>Session</th>
              <th scope="col" className={TH}>Tutor</th>
              <th scope="col" className={TH}>Where</th>
              <th scope="col" className={TH}>Students</th>
              <th scope="col" className={TH}>Outstanding</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => {
              const todo = runSheetChecks(s, new Set(), now).filter((c) => c.tone !== "ok" && c.key !== "labels" && c.key !== "catchups");
              const count = s.studentEnrollments.length;
              return (
                <tr key={s.id}>
                  <td className={`${TD} whitespace-nowrap font-mono`}>
                    {clock(s.startTime, timeZone)}
                    {s.endTime && <span className="block text-[11px] text-ink-3 dark:text-gray-400">to {clock(s.endTime, timeZone)}</span>}
                  </td>
                  <th scope="row" className={`${TD} font-medium`}>
                    {s.title}
                    <span className="mt-1 flex flex-wrap items-center gap-2 font-normal">
                      <StatusChip status={s.status} />
                      {(s.status === "SCHEDULED" || s.status === "LIVE") && <span className="text-xs text-ink-3 dark:text-gray-400">{sessionStatusLabel(s, now)}</span>}
                    </span>
                  </th>
                  <td className={TD}>{s.tutor?.name ?? "—"}</td>
                  <td className={TD}><ModeChip mode={s.sessionMode} physicalLocation={s.physicalLocation} /></td>
                  <td className={TD}>
                    <span className="flex items-center gap-2">
                      <SeatBar count={count} recommended={EFFECTIVE_GROUP_SIZE} />
                      <span className="text-xs">{seatsLabel(count, s.maxStudents)}</span>
                    </span>
                  </td>
                  <td className={TD}>
                    {todo.length === 0 ? (
                      <span className="text-ink-3 dark:text-gray-400">{s.status === "CANCELLED" ? "Cancelled" : "Nothing outstanding"}</span>
                    ) : (
                      <ul className="flex flex-col gap-0.5">
                        {todo.map((c) => (
                          <li key={c.key} className={c.tone === "warn" ? "text-[#A8521A] dark:text-amber-300" : "text-ink-2 dark:text-gray-300"}>
                            {c.key === "wrapup" && c.href ? <Link href={c.href} className="inline-flex min-h-11 items-center underline underline-offset-2">{c.label}</Link> : c.label}
                          </li>
                        ))}
                        {neverStarted(s, now) && (
                          <li className="pt-1">
                            <ResolveSession sessionId={s.id} title={s.title} />
                          </li>
                        )}
                      </ul>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
      {unresolvedEarlier.length > 0 && (
        // WF-5: where the daily reminder sends centre leaders. Sessions from earlier days nobody started: say whether they ran.
        <Card className="flex flex-col gap-2">
          <h2 className="text-[15px] font-semibold text-ink dark:text-white">Not started on earlier days: did they run?</h2>
          <ul className="flex flex-col divide-y divide-line-soft text-sm dark:divide-gray-700">
            {unresolvedEarlier.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 py-2">
                <span>
                  <span className="font-medium text-ink dark:text-white">{r.title}</span>
                  <span className="text-ink-2 dark:text-gray-300">, {formatInZone(r.startTime, timeZone, "dayDateTime")}{r.tutorName ? ` · ${r.tutorName}` : ""}</span>
                </span>
                <ResolveSession sessionId={r.id} title={r.title} />
              </li>
            ))}
          </ul>
        </Card>
      )}
      <EarlierWrapUps rows={earlier} timeZone={timeZone} showTutor />
    </PageBody>
  );
}

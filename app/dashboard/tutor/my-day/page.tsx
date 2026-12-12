// @featuretrace:todays-sessions — /dashboard/tutor/my-day: Today's Sessions, the tutor's run-sheet. Each session: what to do before (plans, labels,
//                                  absences, catch-ups) or after (register, paper), and who's booked with their plan. Home is the workload dashboard.
// Layer: frontend
// Data flow: auth() (TEACHER) → loadTodaysSessions (own, today in centre zone) → runSheetChecks / rosterRows → page; refreshed every 60 s (centre-scoped)
// Related: lib/tutoring/run-sheet.ts
//          lib/tutoring/run-sheet-load.ts
//          app/dashboard/tutor/page.tsx
// @featuretrace:session-wrap-up — Today's Sessions: "Wrap-up: N outstanding" per completed session, and earlier days' outstanding wrap-ups.
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { auth } from "@/lib/auth";
import { loadEarlierWrapUps, loadTodaysSessions } from "@/lib/tutoring/run-sheet-load";
import { EarlierWrapUps } from "@/components/tutoring/EarlierWrapUps";
import { isAfter, rosterRows, runSheetChecks, sheetSummary, type Check, type RunSheetSession } from "@/lib/tutoring/run-sheet";
import { clock, dateEyebrow, sessionPhase, sessionStatusLabel, upNext } from "@/lib/tutoring/my-day";
import { seatsLabel } from "@/lib/tutoring/session-views";
import { EFFECTIVE_GROUP_SIZE } from "@/lib/tutoring/capacity";
import { PageBody } from "@/components/templates";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { SeatBar } from "@/components/ui/SeatBar";
import { ACTION_SECONDARY, ModeChip, SessionActions, StatusChip } from "@/components/tutoring/SessionListParts";
import { AutoRefresh } from "@/components/AutoRefresh";

const TONE: Record<Check["tone"], { Icon: typeof Info; cls: string; word: string }> = {
  ok: { Icon: CheckCircle2, cls: "text-[#1F5C39] dark:text-green-300", word: "Done" },
  warn: { Icon: AlertTriangle, cls: "text-[#A8521A] dark:text-amber-300", word: "To do" },
  info: { Icon: Info, cls: "text-ink-2 dark:text-gray-300", word: "Note" },
};

function Checklist({ checks, heading }: { checks: Check[]; heading: string }) {
  if (checks.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-3 dark:text-gray-400">{heading}</h3>
      <ul className="flex flex-col gap-1.5 text-sm">
        {checks.map((c) => {
          const { Icon, cls, word } = TONE[c.tone];
          return (
            <li key={c.key} className="flex items-center gap-2">
              <Icon className={`h-4 w-4 shrink-0 ${cls}`} aria-hidden="true" />
              <span className="sr-only">{word}: </span>
              {c.href ? (
                <Link href={c.href} className="inline-flex min-h-11 items-center text-ink underline underline-offset-2 dark:text-white">{c.label}</Link>
              ) : (
                <span className="text-ink dark:text-white">{c.label}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SessionBlock({ s, withCatchUp, now, timeZone, open }: { s: RunSheetSession; withCatchUp: Set<string>; now: Date; timeZone: string; open: boolean }) {
  const after = isAfter(s, now);
  const checks = runSheetChecks(s, withCatchUp, now);
  const rows = rosterRows(s, withCatchUp);
  const count = s.studentEnrollments.length;
  const live = sessionPhase(s) === "live";
  const registerHref = checks.find((c) => (c.key === "register" || c.key === "wrapup") && c.href)?.href;
  return (
    <Card className="flex flex-col gap-4" {...(live && { surface: "border-[#C9D8F0] bg-[#F5F8FD] dark:border-blue-800 dark:bg-blue-950/30" })}>
      <div className="flex flex-wrap items-start gap-x-5 gap-y-3">
        <p className="flex w-[78px] flex-col font-mono text-[13px]">
          <span className="font-medium text-ink dark:text-white">{clock(s.startTime, timeZone)}</span>
          {s.endTime && <span className="text-[11px] text-ink-3 dark:text-gray-400">to {clock(s.endTime, timeZone)}</span>}
        </p>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-semibold text-ink dark:text-white">
              <Link href={`/dashboard/tutor/sessions/${s.id}`} className="inline-flex min-h-11 items-center hover:underline">{s.title}</Link>
            </h2>
            <StatusChip status={s.status} />
            {/* Completed and Cancelled: the chip already says it. */}
            {(s.status === "SCHEDULED" || s.status === "LIVE") && <span className="text-xs text-ink-3 dark:text-gray-400">{sessionStatusLabel(s, now)}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-ink-2 dark:text-gray-300">
            <ModeChip mode={s.sessionMode} physicalLocation={s.physicalLocation} />
            <span className="inline-flex items-center gap-2">
              <SeatBar count={count} recommended={EFFECTIVE_GROUP_SIZE} />
              {seatsLabel(count, s.maxStudents)}
            </span>
          </div>
        </div>
        {s.status !== "CANCELLED" && (
          <div className="flex flex-wrap gap-2">
            {after ? (
              registerHref ? (
                <Link href={registerHref} className={ACTION_SECONDARY}>{s.status === "COMPLETED" ? "Wrap up" : "Take register"}<span className="sr-only">: {s.title}</span></Link>
              ) : (
                <Link href={`/dashboard/tutor/sessions/${s.id}`} className={ACTION_SECONDARY}>Open session<span className="sr-only">: {s.title}</span></Link>
              )
            ) : (
              <SessionActions s={{ ...s, studentCount: count }} />
            )}
          </div>
        )}
      </div>

      <Checklist checks={checks} heading={after ? "After the session" : "Before the session"} />

      {count > 0 && (
        <details open={open} className="group">
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium text-ink dark:text-white">
            Who&apos;s booked ({count})
          </summary>
          <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={`Students booked into ${s.title}`}>
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-ink-3 dark:text-gray-400">
                <tr>
                  <th scope="col" className="py-1.5 pr-4 font-medium">Student</th>
                  <th scope="col" className="py-1.5 pr-4 font-medium">Planned work</th>
                  <th scope="col" className="py-1.5 pr-4 font-medium">Register</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-line-soft dark:border-gray-700">
                    <th scope="row" className="py-2 pr-4 font-medium text-ink dark:text-white">
                      <Link href={`/dashboard/tutor/students/${r.id}`} className="inline-flex min-h-11 items-center hover:underline">{r.name}</Link>
                      {r.catchUp && <span className="ml-2 text-xs font-normal text-ink-3 dark:text-gray-400">catch-up open</span>}
                      {r.notice && <span className="ml-2 rounded-full bg-[#FDF1E6] px-2 py-0.5 text-xs font-medium text-[#9A4A0C] dark:bg-amber-900/40 dark:text-amber-200">{r.notice}</span>}
                    </th>
                    <td className="py-2 pr-4 text-ink-2 dark:text-gray-300">
                      {r.plan.length === 0 ? (
                        <span className="text-[#A8521A] dark:text-amber-300">No plan</span>
                      ) : (
                        <>
                          {r.plan.join(" · ")}
                          {r.planDone > 0 && <span className="ml-2 text-xs text-ink-3 dark:text-gray-400">{r.planDone}/{r.plan.length} done</span>}
                        </>
                      )}
                    </td>
                    <td className="py-2 pr-4 text-ink-2 dark:text-gray-300">{r.attendance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </Card>
  );
}

export default async function TodaysSessionsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER") redirect("/dashboard");
  if (!user.centerId) redirect("/dashboard");

  const now = new Date();
  const [{ sessions, withCatchUp, timeZone }, earlier] = await Promise.all([
    loadTodaysSessions(user.id, user.centerId, now),
    loadEarlierWrapUps(user.id, user.centerId, now),
  ]);
  const { sessions: n, students } = sheetSummary(sessions);
  const focus = new Set(upNext(sessions, now).map((s) => s.id));
  const next = sessions.find((s) => s.status === "SCHEDULED" && s.startTime > now);

  return (
    <PageBody gap="gap-5">
      <AutoRefresh everyMs={60_000} />
      <PageHeader
        eyebrow={dateEyebrow(now, timeZone)}
        title="Today's sessions"
        description={
          n === 0
            ? "Nothing on today."
            : `${n} session${n === 1 ? "" : "s"} · ${students} student place${students === 1 ? "" : "s"}${next ? ` · next at ${clock(next.startTime, timeZone)}` : ""}`
        }
        actions={<Link href="/dashboard/tutor/planner" className={ACTION_SECONDARY}>Open planner</Link>}
      />
      <EarlierWrapUps rows={earlier} timeZone={timeZone} />
      {sessions.length === 0 ? (
        <Card>
          <p className="text-sm text-ink-3 dark:text-gray-400">
            No sessions today. <Link href="/dashboard/tutor/sessions" className="inline-flex min-h-11 items-center underline">See all sessions</Link>
          </p>
        </Card>
      ) : (
        sessions.map((s) => <SessionBlock key={s.id} s={s} withCatchUp={withCatchUp} now={now} timeZone={timeZone} open={focus.has(s.id)} />)
      )}
    </PageBody>
  );
}

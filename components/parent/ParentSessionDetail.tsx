// @featuretrace:parent-session — WF-14: one session as a parent sees it, one section per child of theirs in it: attendance, the
// work (or the released report), the tutor's shared notes; report or take back an absence; ask the tutor about it.
// Layer: frontend
// Data flow: app/dashboard/parent/sessions/[id]/page.tsx → childDetail (lib/parent-session.ts) → this view (centre-scoped by the page)
// Related: lib/parent-session.ts
//          components/tutoring/SessionReportView.tsx
//          components/parent/WithdrawAbsenceButton.tsx, components/parent/AskAboutSession.tsx, components/parent/ReportAbsenceButton.tsx
// Tests: tests/api/parent-session.test.ts
import { Chip } from "@/components/ui/Chip";
import { PageBody } from "@/components/templates";
import { PageHeader } from "@/components/ui/PageHeader";
import SessionReportView from "@/components/tutoring/SessionReportView";
import ReportAbsenceButton from "@/components/parent/ReportAbsenceButton";
import WithdrawAbsenceButton from "@/components/parent/WithdrawAbsenceButton";
import AskAboutSession from "@/components/parent/AskAboutSession";
import type { ChildDetail, ParentPhase } from "@/lib/parent-session";

export interface ParentSessionHead {
  id: string;
  title: string;
  /** "Wed 9 Dec · 4:00 PM", centre time. */
  when: string;
  place: string;
  tutor: string;
  phase: ParentPhase;
  /** WF-14b: the report dialog may offer "joining online" (hybrid with a link). */
  online?: boolean;
}

const CARD = "flex flex-col gap-4 rounded-card border border-line bg-white px-5 py-5 dark:border-gray-700 dark:bg-gray-800";
const H3 = "text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2 dark:text-gray-300";
const PHASE_NOTE: Partial<Record<ParentPhase, string>> = {
  cancelled: "This session was cancelled.",
  "not-run": "This session was not started in the app. The centre will confirm whether it ran.",
  live: "The session is on now.",
};

function ChildSection({ s, c }: { s: ParentSessionHead; c: ChildDetail }) {
  const heading = `${s.id}-${c.studentId}`;
  return (
    <section className={CARD} aria-labelledby={heading}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={heading} className="text-[17px] font-semibold text-ink dark:text-white">{c.first}</h2>
        {c.attendance && <Chip bg={c.attendance.bg} ink={c.attendance.ink}>{c.attendance.label}</Chip>}
      </div>

      {c.report ? (
        <SessionReportView body={c.report.body} familyNote={c.report.familyNote} tutorName={s.tutor} />
      ) : (
        c.work.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className={H3}>{s.phase === "done" ? "What they worked on" : "Planned work"}</h3>
            <ul className="flex flex-col gap-2 text-sm">
              {c.work.map((w, i) => (
                <li key={i} className="rounded-xl border border-line-soft px-3.5 py-2.5 dark:border-gray-700">
                  <p className="font-medium text-ink dark:text-white">{w.title}</p>
                  <p className="text-ink-2 dark:text-gray-300">
                    {w.state}
                    {w.next && ` · ${w.next}`}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )
      )}
      {s.phase === "done" && !c.report && (
        <p className="text-[13px] text-ink-2 dark:text-gray-300">The tutor&apos;s report for this session isn&apos;t ready yet.</p>
      )}

      {c.notes.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className={H3}>Notes from the tutor</h3>
          <ul className="flex flex-col gap-2 text-sm">
            {c.notes.map((n, i) => (
              <li key={i}>
                <p className="whitespace-pre-line font-read text-ink dark:text-gray-100">{n.text}</p>
                <p className="text-xs text-ink-2 dark:text-gray-300">
                  {n.by} · {n.when}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-start gap-2">
        {c.canReport && (
          <ReportAbsenceButton sessionId={s.id} studentId={c.studentId} childName={c.first} sessionLabel={`${s.when} · ${s.title}`} reported={false} online={s.online} />
        )}
        {c.canWithdraw && <WithdrawAbsenceButton sessionId={s.id} studentId={c.studentId} childName={c.first} notice={c.notice} />}
        <AskAboutSession sessionId={s.id} studentId={c.studentId} childName={c.first} />
      </div>
    </section>
  );
}

export default function ParentSessionDetail({ session, rows }: { session: ParentSessionHead; rows: ChildDetail[] }) {
  return (
    <PageBody audience="student" width="doc" gap="gap-5">
      <PageHeader size="tier2" eyebrow={session.when} title={session.title} description={`${session.place} · ${session.tutor}. Times are in centre time.`} />
      {PHASE_NOTE[session.phase] && <p className="text-sm text-ink-2 dark:text-gray-300">{PHASE_NOTE[session.phase]}</p>}
      {rows.map((c) => (
        <ChildSection key={c.enrollmentId} s={session} c={c} />
      ))}
    </PageBody>
  );
}

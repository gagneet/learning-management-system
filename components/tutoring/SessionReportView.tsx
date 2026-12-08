// @featuretrace:session-report — WF-3f: one session report as the family reads it (also the reviewer's preview).
// Layer: frontend
// Data flow: SessionReport.body (readReportBody) + familyNote → this view (centre-scoped by the page)
// Related: lib/tutoring/session-report.ts
//          app/dashboard/parent/reports/[id]/page.tsx
//          app/dashboard/supervisor/reports/page.tsx
// Tests: tests/api/session-report.test.ts
import type { ReportBody } from "@/lib/tutoring/session-report";

export default function SessionReportView({ body, familyNote, tutorName }: { body: ReportBody; familyNote: string | null; tutorName?: string | null }) {
  return (
    <div className="flex flex-col gap-4 text-sm text-ink dark:text-gray-100">
      <p>
        <span className="font-semibold">{body.attendance}</span>
      </p>
      {body.lessons.length > 0 && (
        <section aria-label="What they worked on" className="flex flex-col gap-2">
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2 dark:text-gray-300">What they worked on</h3>
          <ul className="flex flex-col gap-2">
            {body.lessons.map((l, n) => (
              <li key={n} className="rounded-xl border border-line-soft px-3.5 py-2.5 dark:border-gray-700">
                <p className="font-medium">{l.title}</p>
                <p className="text-ink-2 dark:text-gray-300">
                  {l.total > 0 ? `${l.done} of ${l.total} done` : "Worked with the tutor"}
                  {l.score !== null && ` · ${l.score}% correct`}
                </p>
                <p className="text-ink-2 dark:text-gray-300">{l.next}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {body.stars.length > 0 && (
        <p>
          <span className="font-medium">Stars from the tutor:</span> {body.stars.join(", ")}
        </p>
      )}
      {familyNote && (
        <section aria-label="A note from the tutor" className="flex flex-col gap-1">
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2 dark:text-gray-300">
            A note from {tutorName ?? "the tutor"}
          </h3>
          <p className="whitespace-pre-line font-read">{familyNote}</p>
        </section>
      )}
    </div>
  );
}

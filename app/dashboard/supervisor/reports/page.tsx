// @featuretrace:session-report — WF-3f: reports waiting for review (edit the note, send to the family), and the ones sent lately.
// Layer: frontend
// Data flow: auth() (centre leaders) → SessionReport (AWAITING_REVIEW, RELEASED) + enrolment, student, session → SessionReportView + ReportReview (centre-scoped)
// Related: components/tutoring/SessionReportView.tsx
//          components/tutoring/ReportReview.tsx
//          app/api/academic/session-reports/[id]/route.ts
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PageCrumb from "@/components/navigation/PageCrumb";
import { PageBody } from "@/components/templates";
import SessionReportView from "@/components/tutoring/SessionReportView";
import ReportReview from "@/components/tutoring/ReportReview";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { readReportBody, REPORT_NOTE_MAX } from "@/lib/tutoring/session-report";

const ROLES = ["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"];
const select = {
  id: true,
  body: true,
  familyNote: true,
  releasedAt: true,
  releasedBy: { select: { name: true } },
  enrollment: { select: { student: { select: { name: true } }, session: { select: { title: true, startTime: true, tutor: { select: { name: true } } } } } },
} as const;

export default async function SessionReportsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!ROLES.includes(user.role)) redirect("/dashboard");

  const centre = user.role === "SUPER_ADMIN" && !user.centerId ? {} : { centreId: user.centerId };
  const tz = await centreTimezone(user.centerId);
  const [waiting, sent] = await Promise.all([
    prisma.sessionReport.findMany({ where: { ...centre, status: "AWAITING_REVIEW" }, select, orderBy: { createdAt: "asc" }, take: 50 }),
    prisma.sessionReport.findMany({ where: { ...centre, status: "RELEASED" }, select, orderBy: { releasedAt: "desc" }, take: 10 }),
  ]);
  const when = (r: (typeof waiting)[number]) => `${r.enrollment.session.title} · ${formatInZone(r.enrollment.session.startTime, tz, "dayDateTime")}`;

  return (
    <>
      <PageCrumb href="/dashboard" label="Home" />
      <PageBody>
        <header className="flex flex-col gap-1">
          <h1 className="text-[22px] font-semibold text-ink dark:text-white">Session reports</h1>
          <p className="text-sm text-ink-2 dark:text-gray-300">
            Each report is built from the tutor&apos;s wrap-up. Read it, edit the note if needed, and send it to the family.
          </p>
        </header>

        <section aria-labelledby="waiting-h" className="flex flex-col gap-4">
          <h2 id="waiting-h" className="text-[15px] font-semibold text-ink dark:text-white">
            Waiting for review · {waiting.length}
          </h2>
          {waiting.length === 0 ? (
            <p className="text-sm text-ink-2 dark:text-gray-300">Nothing to review. Reports appear here when a tutor saves a wrap-up.</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {waiting.map((r) => {
                const name = r.enrollment.student.name ?? "Student";
                return (
                  <li key={r.id} className="flex flex-col gap-3 rounded-card border border-line bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
                    <div>
                      <h3 className="text-[15px] font-semibold text-ink dark:text-white">{name}</h3>
                      <p className="text-xs text-ink-2 dark:text-gray-300">
                        {when(r)} · {r.enrollment.session.tutor.name ?? "Tutor"}
                      </p>
                    </div>
                    <SessionReportView body={readReportBody(r.body)} familyNote={null} />
                    <ReportReview id={r.id} initialNote={r.familyNote} studentName={name.split(" ")[0]} max={REPORT_NOTE_MAX} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {sent.length > 0 && (
          <section aria-labelledby="sent-h" className="flex flex-col gap-2">
            <h2 id="sent-h" className="text-[15px] font-semibold text-ink dark:text-white">Sent lately</h2>
            <ul className="flex flex-col gap-1 text-sm text-ink-2 dark:text-gray-300">
              {sent.map((r) => (
                <li key={r.id}>
                  <span className="font-medium text-ink dark:text-white">{r.enrollment.student.name ?? "Student"}</span> · {when(r)} · sent{" "}
                  {formatInZone(r.releasedAt, tz, "dateTime")}
                  {r.releasedBy?.name ? ` by ${r.releasedBy.name}` : ""}
                </li>
              ))}
            </ul>
          </section>
        )}
      </PageBody>
    </>
  );
}

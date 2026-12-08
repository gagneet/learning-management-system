// @featuretrace:session-report — WF-3f: a parent reads their child's released session report (linked from the notification and email).
// Layer: frontend
// Data flow: auth() (PARENT) → SessionReport (RELEASED, own child only) → SessionReportView (centre-scoped by the child)
// Related: components/tutoring/SessionReportView.tsx
//          lib/tutoring/session-report-db.ts
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PageCrumb from "@/components/navigation/PageCrumb";
import { PageBody } from "@/components/templates";
import SessionReportView from "@/components/tutoring/SessionReportView";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { readReportBody } from "@/lib/tutoring/session-report";

export default async function ParentReportPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role !== "PARENT") redirect("/dashboard");
  const { id } = await params;

  // Only a released report of the parent's own child; anything else is "not found" (never reveal other families').
  const r = await prisma.sessionReport.findFirst({
    where: { id, status: "RELEASED", enrollment: { student: { parentId: session.user.id } } },
    select: {
      centreId: true,
      body: true,
      familyNote: true,
      enrollment: { select: { student: { select: { name: true } }, session: { select: { title: true, startTime: true, tutor: { select: { name: true } } } } } },
    },
  });
  if (!r) notFound();
  const tz = await centreTimezone(r.centreId);
  const child = r.enrollment.student.name ?? "Your child";

  return (
    <>
      <PageCrumb href="/dashboard/parent/sessions" label="Sessions" />
      <PageBody audience="student" width="doc">
        <header className="flex flex-col gap-1">
          <p className="text-xs text-ink-2 dark:text-gray-300">{formatInZone(r.enrollment.session.startTime, tz, "dayDateTime")}</p>
          <h1 className="text-[22px] font-semibold text-ink dark:text-white">
            {child}: {r.enrollment.session.title}
          </h1>
        </header>
        <SessionReportView body={readReportBody(r.body)} familyNote={r.familyNote} tutorName={r.enrollment.session.tutor.name} />
      </PageBody>
    </>
  );
}

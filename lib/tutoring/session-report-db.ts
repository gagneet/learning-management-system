// @featuretrace:session-report — WF-3f: session reports in the database: saved with the wrap-up, released by a reviewer
//                                (or at once when the centre does not review), and the family told (in the app and by email).
// Layer: service
// Data flow: wrap-up save → saveReports → SessionReport; release → notifyReleased → Notification + sendEmail to the parent (centre-scoped)
// Related: lib/tutoring/session-report.ts
//          app/api/academic/sessions/[sessionId]/wrap-up/route.ts
//          app/api/academic/session-reports/[id]/route.ts
//          lib/email.ts
// Table: SessionReport
// Tests: tests/api/session-report.test.ts
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { NOTIFICATION_TEMPLATES } from "@/lib/notifications";
import { sendEmail } from "@/lib/email";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import type { ReportBody } from "@/lib/tutoring/session-report";

/**
 * Saves (or rebuilds) each enrolment's report in the wrap-up transaction: held for review, or released at once when the
 * centre does not review. The caller has already refused enrolments whose report was released. Returns the ids released now.
 */
export async function saveReports(
  tx: Prisma.TransactionClient,
  args: { centreId: string; review: boolean; now: Date; byId: string; reports: { enrollmentId: string; body: ReportBody; familyNote: string | null }[] },
): Promise<string[]> {
  const released: string[] = [];
  for (const r of args.reports) {
    const data = {
      body: r.body as unknown as Prisma.InputJsonValue,
      familyNote: r.familyNote,
      ...(args.review
        ? { status: "AWAITING_REVIEW" as const, releasedAt: null, releasedById: null }
        : { status: "RELEASED" as const, releasedAt: args.now, releasedById: args.byId }),
    };
    const saved = await tx.sessionReport.upsert({
      where: { enrollmentId: r.enrollmentId },
      update: data,
      create: { ...data, enrollmentId: r.enrollmentId, centreId: args.centreId },
      select: { id: true },
    });
    if (!args.review) released.push(saved.id);
  }
  return released;
}

/** Enrolments whose report has gone to the family: their outcomes can no longer change. */
export async function releasedEnrolments(enrollmentIds: string[]): Promise<Set<string>> {
  if (enrollmentIds.length === 0) return new Set();
  const rows = await prisma.sessionReport.findMany({
    where: { enrollmentId: { in: enrollmentIds }, status: "RELEASED" },
    select: { enrollmentId: true },
  });
  return new Set(rows.map((r) => r.enrollmentId));
}

/**
 * Tells each released report's parent: an in-app notification and an email with the link. Never throws (the report is
 * released either way); returns how many families were told.
 */
export async function notifyReleased(reportIds: string[]): Promise<number> {
  if (reportIds.length === 0) return 0;
  try {
    const reports = await prisma.sessionReport.findMany({
      where: { id: { in: reportIds }, status: "RELEASED" },
      select: {
        id: true,
        centreId: true,
        enrollment: {
          select: {
            student: { select: { name: true, parent: { select: { id: true, email: true, name: true } } } },
            session: { select: { title: true, startTime: true } },
          },
        },
      },
    });
    const tmpl = NOTIFICATION_TEMPLATES.SESSION_REPORT_READY;
    const base = process.env.NEXTAUTH_URL ?? "";
    let told = 0;
    for (const r of reports) {
      const parent = r.enrollment.student.parent;
      if (!parent) continue;
      const data = {
        reportId: r.id,
        studentName: r.enrollment.student.name ?? "Your child",
        sessionTitle: r.enrollment.session.title,
        sessionDate: formatInZone(r.enrollment.session.startTime, await centreTimezone(r.centreId), "date"),
      };
      const link = tmpl.getLink?.(data) ?? null;
      await prisma.notification.create({
        data: { type: tmpl.type, userId: parent.id, title: tmpl.title, message: tmpl.getMessage(data), link, priority: tmpl.priority, read: false, data },
      });
      if (parent.email) {
        await sendEmail({
          to: parent.email,
          subject: `${data.studentName}'s session report: ${data.sessionTitle}`,
          text: `Hello${parent.name ? ` ${parent.name}` : ""},\n\n${tmpl.getMessage(data)}\n\nRead it here: ${base}${link ?? ""}\n`,
        });
      }
      told += 1;
    }
    return told;
  } catch (error) {
    console.error("notifyReleased failed:", error);
    return 0;
  }
}

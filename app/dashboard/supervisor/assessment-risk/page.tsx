// @featuretrace:assessment-risk — Students at risk (template B): every flagged student, not just the overview's top 5, with an owner.
// No follow-up record exists in the schema yet, so the row's next step is the student's assessment (or promotion) page.
// Layer: frontend
// Data flow: auth → loadRisk(centre) → mergeRiskKinds → attendanceWeeks (holiday weeks, R2-4)/expectedSchoolYear → AssessmentRiskClient
// Related: lib/supervisor/risk.ts
//          app/dashboard/supervisor/assessment-risk/AssessmentRiskClient.tsx
// Tests: tests/api/supervisor-risk.test.ts, tests/ux-lists.spec.ts, tests/assessment-phase7-8.spec.ts
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { attendanceWeeks } from "@/lib/supervisor-analytics";
import { expectedSchoolYear, isHolidaySpan } from "@/lib/academic/school-terms";
import { centreTimezone, zonedParts } from "@/lib/academic/route-helpers";
import { prisma } from "@/lib/prisma";
import { yearName } from "@/lib/parent-overview";
import { loadRisk, mergeRiskKinds, riskCounts } from "@/lib/supervisor/risk";
import { ListPage } from "@/components/templates";
import { StatTile } from "@/components/ui/Card";
import { AssessmentRiskClient, type RiskTableRow } from "./AssessmentRiskClient";

export default async function AssessmentRiskPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const { user } = session;
  if (user.role !== "CENTER_ADMIN" && user.role !== "CENTER_SUPERVISOR" && user.role !== "SUPER_ADMIN" && user.role !== "TEACHER") {
    redirect("/dashboard");
  }

  const now = new Date();
  const tz = await centreTimezone(user.centerId);
  const [{ signals, attendanceBy, latestTutor, dateOfBirth, foundationYear }, home] = await Promise.all([
    loadRisk(user.role !== "SUPER_ADMIN" ? user.centerId : undefined, now, tz),
    // R2-4: school-holiday weeks in the attendance strip come from the centre's terms
    user.centerId ? prisma.center.findUnique({ where: { id: user.centerId }, select: { settings: true } }) : null,
  ]);
  const settings = home?.settings ?? null;
  const calendarYear = zonedParts(now, tz).year;
  const merged = mergeRiskKinds(signals);
  const counts = riskCounts(merged);
  const high = merged.filter((r) => r.severity === "high").length;

  const rows: RiskTableRow[] = merged.map((r) => {
    const year = expectedSchoolYear(dateOfBirth(r.studentId), foundationYear(r.studentId), calendarYear);
    return {
      ...r,
      tutor: r.tutor ?? latestTutor(r.studentId),
      year: year === null ? null : yearName(year),
      weeks: attendanceWeeks(attendanceBy.get(r.studentId) ?? [], now, 8, (a, b) => isHolidaySpan(settings, tz, a, b)),
      action: r.promote
        ? { href: `/dashboard/tutor/students/${r.studentId}/promote?subject=${encodeURIComponent(r.promote)}`, label: "Promote" }
        : { href: `/dashboard/tutor/students/${r.studentId}/assessment`, label: "Open assessment" },
    };
  });

  return (
    <ListPage
      eyebrow="Assessment"
      title="Students at risk"
      description="Students who need attention: behind their year, not progressing, waiting on revision or a level test, missing sessions or catch-ups."
      toolbar={
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Flagged students" value={counts.all} delta={high ? `${high} with two or more reasons` : undefined} tone={high ? "warning" : "default"} />
          <StatTile label="No progress, 14+ days" value={counts["no-progress"]} />
          <StatTile label="Needs revision" value={counts["needs-revision"]} />
          <StatTile label="Promotion overdue, 7+ days" value={counts["promotion-overdue"]} />
        </div>
      }
    >
      <AssessmentRiskClient rows={rows} />
    </ListPage>
  );
}

// @featuretrace:assessment-analytics — Assessment KPIs (template G): KPI strip, weekly trend lines (lessons marked, level tests),
// placements by subject and by level, with the CSV export and links to the risk and analytics pages.
// Layer: frontend
// Data flow: auth → Prisma (placements, completions, promotion attempts; centre-scoped) → weeklyCounts → AnalyticsPage / LineChart / BarChart
// Related: lib/supervisor/assessment-analytics.ts, app/api/v1/assessment-export/route.ts, components/templates/AnalyticsPage.tsx
// Tests: tests/api/assessment-analytics.test.ts, tests/assessment-phase7-8.spec.ts
import { METRIC_HINT } from "@/lib/supervisor-analytics";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { subjectName } from "@/lib/parent-overview";
import { weeklyCounts } from "@/lib/supervisor/assessment-analytics";
import { AnalyticsPage, secondaryButton, type Kpi } from "@/components/templates";
import { LineChart } from "@/components/charts/LineChart";
import { BarChart } from "@/components/charts/BarChart";
import { SERIES } from "@/lib/design/tokens";
import { textLink } from "@/components/list/ListToolbar";

const DAY = 24 * 60 * 60 * 1000;
const WEEKS = 8;

export default async function AssessmentKPIsPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const { user } = session;
  if (user.role !== "CENTER_ADMIN" && user.role !== "CENTER_SUPERVISOR" && user.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  const centre = user.role === "SUPER_ADMIN" ? {} : { centreId: user.centerId };
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * DAY);
  const since = new Date(now.getTime() - WEEKS * 7 * DAY);

  const [totalPlacements, subjectCounts, avgData, readyForPromotion, promotionAttempts, noProgress, needsRevision, levelDistribution, marked, tests] =
    await Promise.all([
      prisma.studentAgeAssessment.count({ where: { ...centre, status: { not: "ARCHIVED" } } }),
      prisma.studentAgeAssessment.groupBy({ by: ["subject"], where: { ...centre, status: { not: "ARCHIVED" } }, _count: true }),
      prisma.studentAgeAssessment.aggregate({ where: { ...centre, status: { not: "ARCHIVED" } }, _avg: { lessonsCompleted: true } }),
      prisma.studentAgeAssessment.count({ where: { ...centre, readyForPromotion: true, status: { not: "ARCHIVED" } } }),
      prisma.agePromotionAttempt.groupBy({ by: ["outcome"], where: { ...centre, outcome: { not: "PENDING" } }, _count: true }),
      prisma.studentAgeAssessment.count({ where: { ...centre, status: "ACTIVE", lessonsCompleted: 0, placedAt: { lt: sevenDaysAgo } } }),
      prisma.ageLessonCompletion.count({ where: { ...centre, status: "NEEDS_REVISION" } }),
      prisma.studentAgeAssessment.groupBy({
        by: ["currentAgeId"],
        where: { ...centre, status: { not: "ARCHIVED" } },
        _count: true,
        orderBy: { _count: { currentAgeId: "desc" } },
      }),
      // Trend lines: lessons marked, and level tests taken / passed, in the last 8 weeks.
      prisma.ageLessonCompletion.findMany({ where: { ...centre, status: "MARKED", gradedAt: { gte: since } }, select: { gradedAt: true } }),
      prisma.agePromotionAttempt.findMany({ where: { ...centre, startedAt: { gte: since }, outcome: { not: "PENDING" } }, select: { startedAt: true, outcome: true } }),
    ]);

  const totalAttempts = promotionAttempts.reduce((s, a) => s + a._count, 0);
  const passed = promotionAttempts.filter((a) => a.outcome === "PROMOTED" || a.outcome === "LEVEL_SKIPPED").reduce((s, a) => s + a._count, 0);
  const successRate = totalAttempts > 0 ? Math.round((passed / totalAttempts) * 100) : null;

  const ages = await prisma.assessmentAge.findMany({
    where: { id: { in: levelDistribution.map((l) => l.currentAgeId) } },
    select: { id: true, displayLabel: true, australianYear: true, ageYear: true, ageMonth: true },
  });
  const ageMap = new Map(ages.map((a) => [a.id, a]));
  const levels = levelDistribution
    .map((l) => ({ age: ageMap.get(l.currentAgeId), count: l._count }))
    .sort((a, b) => (a.age?.ageYear ?? 0) - (b.age?.ageYear ?? 0) || (a.age?.ageMonth ?? 0) - (b.age?.ageMonth ?? 0));

  const weekLabels = Array.from({ length: WEEKS }, (_, i) => (i === WEEKS - 1 ? "This wk" : `−${WEEKS - 1 - i} wk`));
  const markedWeekly = weeklyCounts(marked.flatMap((m) => (m.gradedAt ? [m.gradedAt] : [])), now, WEEKS);
  const testsWeekly = weeklyCounts(tests.map((t) => t.startedAt), now, WEEKS);
  const passedWeekly = weeklyCounts(tests.filter((t) => t.outcome === "PROMOTED" || t.outcome === "LEVEL_SKIPPED").map((t) => t.startedAt), now, WEEKS);
  const thisWeek = markedWeekly[WEEKS - 1];
  const lastWeek = markedWeekly[WEEKS - 2];

  const kpis: Kpi[] = [
    { label: "Active placements", value: totalPlacements, trend: "none" },
    { label: "Avg lessons completed", value: Math.round((avgData._avg.lessonsCompleted ?? 0) * 10) / 10, delta: "Per active placement", trend: "none" },
    { label: "Ready for promotion", value: readyForPromotion, delta: "Waiting for a level test", trend: "none" },
    {
      label: "Promotion success",
      value: successRate === null ? "—" : `${successRate}%`,
      delta: totalAttempts ? `${passed} of ${totalAttempts} tests, all time` : "No tests yet",
      trend: "none",
    },
    { label: "No progress", value: noProgress, delta: "Placed 7+ days, 0 lessons", trend: noProgress > 0 ? "bad" : "none" },
    { label: "Lessons marked, this week", hint: METRIC_HINT.lessonsMarked("this week"), value: thisWeek, delta: `${lastWeek} the week before`, trend: thisWeek >= lastWeek ? "good" : "bad", direction: thisWeek >= lastWeek ? "up" : "down" },
  ];

  return (
    <AnalyticsPage
      eyebrow="Assessment"
      title="Assessment KPIs"
      description={`Placements, progress and promotions across the centre. ${needsRevision} lesson${needsRevision === 1 ? "" : "s"} currently need${needsRevision === 1 ? "s" : ""} revision.`}
      controls={
        <a href="/api/v1/assessment-export" download className={secondaryButton}>
          <Download className="h-4 w-4" aria-hidden="true" />
          Export CSV
        </a>
      }
      kpis={kpis}
      charts={
        <>
          <LineChart
            title="Lessons marked per week"
            note={`last ${WEEKS} weeks`}
            xLabels={weekLabels}
            series={[{ label: "Lessons marked", color: SERIES.within, values: markedWeekly }]}
            min={0}
          />
          <LineChart
            title="Level tests per week"
            note={`last ${WEEKS} weeks`}
            xLabels={weekLabels}
            series={[
              { label: "Tests taken", color: "#2F62B8", values: testsWeekly },
              { label: "Passed", color: "#2E7D4F", values: passedWeekly, dots: true },
            ]}
            min={0}
          />
          <BarChart
            title="Placements by subject"
            note="active placements"
            data={[...subjectCounts].sort((a, b) => b._count - a._count).map((s) => ({ label: subjectName(s.subject), value: s._count }))}
            valueLabel="Placements"
          />
          <BarChart
            title="Placements by level"
            note="current assessment level, youngest first"
            data={levels.map((l) => ({ label: l.age ? `${l.age.displayLabel}${l.age.australianYear ? ` · ${l.age.australianYear}` : ""}` : "Unknown", value: l.count }))}
            valueLabel="Placements"
            color="#5B4FC4"
          />
        </>
      }
    >
      <p className="flex flex-wrap gap-x-6 text-sm">
        <Link href="/dashboard/supervisor/assessment-risk" className={textLink}>Students at risk</Link>
        <Link href="/dashboard/supervisor/assessment-analytics" className={textLink}>Assessment analytics</Link>
      </p>
    </AnalyticsPage>
  );
}

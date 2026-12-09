// @featuretrace:p7-admin — System analytics (template G, R2-12): measures of this product for the period, in total and by centre:
// active students, sessions delivered, attendance, lessons marked, time to mark. A super admin sees all centres or picks one.
// Layer: router
// Data flow: auth() (admins) + ?period= ?centre= → analyticsScope → periodRanges (centre time) → Prisma (centre-scoped) → measureRows → AnalyticsPage
// Related: lib/admin/system-analytics.ts, lib/supervisor-analytics.ts, components/templates/AnalyticsPage.tsx, docs/metrics.md
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { AnalyticsPage, DataTable, TD, TH, inputClass, secondaryButton, type Kpi } from "@/components/templates";
import { Segmented } from "@/components/ui/Segmented";
import { METRIC_HINT, PERIODS, parsePeriod, periodRanges } from "@/lib/supervisor-analytics";
import { analyticsScope, hoursLabel, measureRows } from "@/lib/admin/system-analytics";

const BASE = "/admin/analytics";
const pct = (v: number | null) => (v === null ? "—" : `${v}%`);

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Promise<{ period?: string; centre?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"].includes(user.role)) redirect("/dashboard");

  const sp = await searchParams;
  const period = parsePeriod(sp.period);
  const superAdmin = user.role === "SUPER_ADMIN";
  const allCentres = await prisma.center.findMany({
    where: superAdmin ? {} : { id: user.centerId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  // Edge (R2-12): a super admin with no centre picked sees every centre (totals + one row each); periods in their home centre's time.
  const scope = analyticsScope(user.role, user.centerId, typeof sp.centre === "string" ? sp.centre : undefined, allCentres);
  const centres = scope.centreIds ? allCentres.filter((c) => scope.centreIds?.includes(c.id)) : allCentres;
  const clockCentre = scope.picked ?? user.centerId;
  // Term dates (R2-4) come from the same centre as the clock.
  const [tz, clock] = await Promise.all([
    centreTimezone(clockCentre),
    prisma.center.findUnique({ where: { id: clockCentre }, select: { settings: true } }),
  ]);
  const ranges = periodRanges(period, new Date(), tz, clock?.settings ?? null);
  const centre = scope.centreIds ? { centreId: { in: scope.centreIds } } : {};
  const inPeriod: Prisma.SessionWhereInput = { ...centre, startTime: { gte: ranges.current.start, lt: ranges.current.end }, status: { not: "CANCELLED" } };

  const [enrolments, delivered, attendance, marked] = await Promise.all([
    prisma.studentSessionEnrollment.findMany({ where: { session: inPeriod }, select: { centreId: true, studentId: true }, distinct: ["centreId", "studentId"] }),
    prisma.session.findMany({ where: { ...inPeriod, status: "COMPLETED" }, select: { centreId: true } }),
    prisma.attendanceRecord.findMany({ where: { session: inPeriod }, select: { centreId: true, status: true } }),
    prisma.ageLessonCompletion.findMany({
      where: { ...centre, status: "MARKED", gradedAt: { gte: ranges.current.start, lt: ranges.current.end } },
      select: { centreId: true, completedAt: true, gradedAt: true },
    }),
  ]);
  const { rows, total } = measureRows(centres, { enrolments, delivered, attendance, marked });

  const kpis: Kpi[] = [
    { label: "Active students", value: total.activeStudents, hint: METRIC_HINT.activeStudents(ranges.thisLabel), trend: "none" },
    { label: "Sessions delivered", value: total.sessionsDelivered, hint: `Sessions completed ${ranges.thisLabel}`, trend: "none" },
    { label: "Attendance", value: pct(total.attendance), hint: `Present or late out of marked attendance, ${ranges.thisLabel}`, trend: "none" },
    { label: "Lessons marked", value: total.lessonsMarked, hint: METRIC_HINT.lessonsMarked(ranges.thisLabel), trend: "none" },
    { label: "Time to mark", value: hoursLabel(total.hoursToMark), delta: "Median, hand-in to marked", hint: `Median time from hand-in to marked, level lessons marked ${ranges.thisLabel}`, trend: "none" },
  ];
  const href = (p: string) => `${BASE}?period=${p}${superAdmin && scope.picked ? `&centre=${scope.picked}` : ""}`;

  return (
    <AnalyticsPage
      eyebrow={`${scope.label} · ${ranges.label}`}
      title="System Analytics"
      description="How the product is used: students in sessions, sessions delivered, attendance, and how much is marked and how fast."
      controls={
        <>
          {superAdmin && (
            <form method="get" action={BASE} className="flex items-center gap-2">
              <input type="hidden" name="period" value={period} />
              <label htmlFor="centre" className="sr-only">Centre</label>
              <select id="centre" name="centre" defaultValue={scope.picked ?? ""} className={`${inputClass} w-auto`}>
                <option value="">All centres</option>
                {allCentres.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <button type="submit" className={secondaryButton}>Show</button>
            </form>
          )}
          <Segmented label="Period" value={period} options={PERIODS.map((p) => ({ value: p.value, label: p.label, href: href(p.value) }))} />
        </>
      }
      kpis={kpis}
    >
      <section aria-labelledby="centres-title" className="flex flex-col gap-3">
        <h2 id="centres-title" className="text-lg font-semibold text-ink dark:text-white">By centre</h2>
        <DataTable caption={`Measures by centre, ${ranges.thisLabel}`} minWidth={720}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Centre</th>
              <th scope="col" className={`${TH} text-right`}>Active students</th>
              <th scope="col" className={`${TH} text-right`}>Sessions delivered</th>
              <th scope="col" className={`${TH} text-right`}>Attendance</th>
              <th scope="col" className={`${TH} text-right`}>Lessons marked</th>
              <th scope="col" className={`${TH} text-right`}>Time to mark</th>
            </tr>
          </thead>
          <tbody>
            {[...rows, ...(rows.length > 1 ? [total] : [])].map((r) => (
              <tr key={r.id} className={r.id === "all" ? "font-semibold" : undefined}>
                <th scope="row" className={`${TD} text-left font-medium`}>{r.name}</th>
                <td className={`${TD} text-right font-mono`}>{r.activeStudents}</td>
                <td className={`${TD} text-right font-mono`}>{r.sessionsDelivered}</td>
                <td className={`${TD} text-right font-mono`}>{pct(r.attendance)}</td>
                <td className={`${TD} text-right font-mono`}>{r.lessonsMarked}</td>
                <td className={`${TD} text-right font-mono`}>{hoursLabel(r.hoursToMark)}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      </section>
    </AnalyticsPage>
  );
}

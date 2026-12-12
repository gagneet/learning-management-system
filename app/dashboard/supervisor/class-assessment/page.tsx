// @featuretrace:assessment-analytics — Class Assessment (template G): each active class with its students' level-gap distribution,
// and the class list linking to the class detail.
// Layer: frontend
// Data flow: auth → active ClassCohorts (centre) + members' placements → studentGap → gapCounts → StackedBars + DataTable
// Related: lib/supervisor/assessment-analytics.ts, app/dashboard/supervisor/class-assessment/[classId]/page.tsx
// Tests: tests/api/assessment-analytics.test.ts, tests/assessment-phase5-6.spec.ts
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { subjectName } from "@/lib/parent-overview";
import { classSubjectGap, gapCounts } from "@/lib/supervisor/assessment-analytics";
import { AnalyticsPage, DataTable, TD, TH, type Kpi } from "@/components/templates";
import { StackedBars } from "@/components/charts/StackedBars";
import { GAP_BUCKETS } from "@/components/charts/scale";
import { centreTimezone } from "@/lib/academic/route-helpers";

const BASE = "/dashboard/supervisor/class-assessment";

export default async function ClassAssessmentIndexPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const { user } = session;
  if (user.role !== "TEACHER" && user.role !== "CENTER_ADMIN" && user.role !== "CENTER_SUPERVISOR" && user.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  const centre = user.role === "SUPER_ADMIN" ? {} : { centreId: user.centerId };
  const classes = await prisma.classCohort.findMany({
    where: { ...centre, status: "ACTIVE" },
    select: {
      id: true,
      name: true,
      subject: true,
      teacher: { select: { name: true } },
      members: {
        where: { status: "ACTIVE" },
        select: {
          student: {
            select: {
              dateOfBirth: true,
              studentAgeAssessments: { where: { status: { not: "ARCHIVED" } }, select: { subject: true, currentAge: { select: { ageYear: true, ageMonth: true } } } },
            },
          },
        },
      },
    },
    orderBy: [{ name: "asc" }],
  });

  const now = new Date();
  const tz = await centreTimezone(user.centerId);
  // R2-14: a levelled class reads its own subject only; a course class ("Computer science") shows n/a.
  const rows = classes.map((c) => {
    const gaps = c.members.map(({ student: s }) => classSubjectGap(c.subject, s.dateOfBirth, s.studentAgeAssessments, now, tz));
    const levelled = gaps.length === 0 || gaps[0].levelled;
    const g = gaps.map((x) => x.gap);
    return { ...c, levelled, students: c.members.length, counts: gapCounts(g), placed: g.filter((x) => x !== null).length };
  });
  const totalStudents = rows.reduce((a, r) => a + r.students, 0);
  const behind2 = rows.reduce((a, r) => a + r.counts.behind2, 0);

  const kpis: Kpi[] = [
    { label: "Active classes", value: rows.length, trend: "none" },
    { label: "Students in classes", value: totalStudents, trend: "none" },
    { label: "Subjects covered", value: new Set(rows.map((r) => r.subject).filter(Boolean)).size, trend: "none" },
    { label: "Behind 2+ years", value: behind2, delta: "Students, across classes", trend: behind2 > 0 ? "bad" : "none" },
  ];
  const charted = rows.filter((r) => r.placed > 0);

  return (
    <AnalyticsPage
      eyebrow="Assessment"
      title="Class Assessment"
      description="How far each class's students are from their age-expected level. Open a class to see every student."
      kpis={kpis}
    >
      {rows.length === 0 ? (
        <div className="rounded-card border border-line bg-white px-6 py-10 text-center dark:border-gray-700 dark:bg-gray-800">
          <p className="text-base text-ink dark:text-white">No active classes yet.</p>
          <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">Classes appear here once they are created and set to active.</p>
        </div>
      ) : (
        <>
          {charted.length > 0 && (
            <StackedBars
              title="Level gap by class"
              note="each placed student once · class subject where placed"
              series={GAP_BUCKETS.map((b) => ({ key: b.key, label: b.label, color: b.color }))}
              rows={charted.map((r) => ({ label: r.name, values: r.counts, aside: String(r.placed) }))}
              mode="percent"
            />
          )}
          <DataTable caption="Active classes" minWidth={720}>
            <thead>
              <tr>
                <th scope="col" className={TH}>Class</th>
                <th scope="col" className={TH}>Subject</th>
                <th scope="col" className={TH}>Tutor</th>
                <th scope="col" className={`${TH} text-right`}>Students</th>
                <th scope="col" className={`${TH} text-right`}>Behind 2+ yrs</th>
                <th scope="col" className={`${TH} text-right`}>Within 1 yr or ahead</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <th scope="row" className={`${TD} text-left`}>
                    <Link href={`${BASE}/${r.id}`} className="inline-flex min-h-11 items-center font-semibold text-[var(--role-ink,#0E6E78)] underline-offset-4 hover:underline dark:text-blue-300">
                      {r.name}
                    </Link>
                  </th>
                  <td className={TD}>{r.subject ? subjectName(r.subject.toUpperCase() === "MATHS" ? "MATHEMATICS" : r.subject.toUpperCase()) : "—"}</td>
                  <td className={`${TD} text-ink-2 dark:text-gray-300`}>{r.teacher.name ?? "—"}</td>
                  <td className={`${TD} text-right tabular-nums`}>{r.students}</td>
                  {r.levelled ? (
                    <>
                      <td className={`${TD} text-right tabular-nums ${r.counts.behind2 ? "font-semibold text-[#C2362B] dark:text-red-300" : ""}`}>{r.counts.behind2}</td>
                      <td className={`${TD} text-right tabular-nums`}>{r.counts.within + r.counts.ahead}</td>
                    </>
                  ) : (
                    <td colSpan={2} className={`${TD} text-right text-ink-3 dark:text-gray-400`}>
                      n/a <span className="sr-only">(no levels in this subject)</span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </DataTable>
        </>
      )}
    </AnalyticsPage>
  );
}

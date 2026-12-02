// @featuretrace:p7-admin — System analytics (template G): KPIs, users by role and courses by status, and (Super Admin) a per-centre table.
// Layer: router
// Data flow: auth() (admins; centre-scoped unless SUPER_ADMIN) → counts + groupBy → roleBars / statusBars → AnalyticsPage
// Related: lib/admin/system-analytics.ts, components/templates/AnalyticsPage.tsx, components/charts/BarChart.tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AnalyticsPage, DataTable, TD, TH, type Kpi } from "@/components/templates";
import { BarChart } from "@/components/charts/BarChart";
import { roleBars, statusBars } from "@/lib/admin/system-analytics";

export default async function AdminAnalyticsPage() {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  // Only admins can access this page
  if (!["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"].includes(user.role)) {
    redirect("/dashboard");
  }

  const superAdmin = user.role === "SUPER_ADMIN";
  const where: { centerId?: string } = superAdmin ? {} : { centerId: user.centerId as string };

  const [totalUsers, totalCourses, totalEnrollments, usersByRole, coursesByStatus, centres] = await Promise.all([
    prisma.user.count({ where }),
    prisma.course.count({ where }),
    prisma.enrollment.count({ where: superAdmin ? {} : { course: { centerId: user.centerId } } }),
    prisma.user.groupBy({ by: ["role"], where, _count: true }),
    prisma.course.groupBy({ by: ["status"], where, _count: true }),
    superAdmin
      ? prisma.center.findMany({ select: { id: true, name: true, _count: { select: { users: true, courses: true } } }, orderBy: { name: "asc" } })
      : Promise.resolve([]),
  ]);
  const centreEnrolments = await Promise.all(centres.map((c) => prisma.enrollment.count({ where: { course: { centerId: c.id } } })));

  const kpis: Kpi[] = [
    { label: "Users", value: totalUsers, delta: "All roles", trend: "none" },
    { label: "Courses", value: totalCourses, delta: "Any status", trend: "none" },
    { label: "Enrolments", value: totalEnrollments, delta: "Student enrolments", trend: "none" },
    { label: "Enrolments per course", value: totalCourses > 0 ? (totalEnrollments / totalCourses).toFixed(1) : "0", trend: "none" },
    { label: "Enrolments per user", value: `${totalUsers > 0 ? ((totalEnrollments / totalUsers) * 100).toFixed(1) : 0}%`, delta: "Enrolments ÷ users, all roles", trend: "none" },
  ];

  return (
    <AnalyticsPage
      eyebrow={superAdmin ? "All centres" : user.centerName}
      title="System Analytics"
      description="Who uses the platform and what they are enrolled in."
      kpis={kpis}
      charts={
        <>
          <BarChart title="Users by role" data={roleBars(usersByRole)} colorFor={(b) => b.color ?? "#2F62B8"} valueLabel="Users" />
          <BarChart title="Courses by status" data={statusBars(coursesByStatus)} colorFor={(b) => b.color ?? "#2F62B8"} valueLabel="Courses" />
        </>
      }
    >
      {superAdmin && centres.length > 0 && (
        <section aria-labelledby="centres-title" className="flex flex-col gap-3">
          <h2 id="centres-title" className="text-lg font-semibold text-ink dark:text-white">
            By centre
          </h2>
          <DataTable caption="Users, courses and enrolments by centre" minWidth={520}>
            <thead>
              <tr>
                <th scope="col" className={TH}>Centre</th>
                <th scope="col" className={`${TH} text-right`}>Users</th>
                <th scope="col" className={`${TH} text-right`}>Courses</th>
                <th scope="col" className={`${TH} text-right`}>Enrolments</th>
              </tr>
            </thead>
            <tbody>
              {centres.map((c, i) => (
                <tr key={c.id}>
                  <th scope="row" className={`${TD} text-left font-medium`}>{c.name}</th>
                  <td className={`${TD} text-right font-mono`}>{c._count.users}</td>
                  <td className={`${TD} text-right font-mono`}>{c._count.courses}</td>
                  <td className={`${TD} text-right font-mono`}>{centreEnrolments[i]}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </section>
      )}
    </AnalyticsPage>
  );
}

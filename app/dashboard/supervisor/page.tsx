// @featuretrace:supervisor-analytics — Centre overview for supervisors, centre admins and finance (finance sees revenue first).
// Layer: frontend
// Data flow: ?period= → loadSupervisorOverview (lib/supervisor/overview.ts) → SupervisorAnalyticsView
// Related: lib/supervisor/overview.ts
//          app/dashboard/supervisor/SupervisorAnalyticsView.tsx
//          app/dashboard/supervisor/export/route.ts
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { parsePeriod } from "@/lib/supervisor-analytics";
import { loadSupervisorOverview, OVERVIEW_ROLES } from "@/lib/supervisor/overview";
import { SupervisorAnalyticsView } from "./SupervisorAnalyticsView";

export default async function SupervisorDashboardPage({ searchParams }: { searchParams: Promise<{ period?: string | string[] }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!OVERVIEW_ROLES.includes(session.user.role)) redirect("/dashboard");

  const view = await loadSupervisorOverview(session, parsePeriod((await searchParams).period));
  return (
    <main id="main-content" className="flex-1 scroll-mt-20 px-4 pb-10 pt-7 sm:px-8">
      <SupervisorAnalyticsView v={view} />
    </main>
  );
}

// @featuretrace:supervisor-export — GET the centre overview as CSV for ?period= (week | term | year).
// Layer: router
// Data flow: session → OVERVIEW_ROLES → loadSupervisorOverview (centre-scoped, D5 money rules) → overviewCsv → download (centre-scoped)
// Related: lib/supervisor/overview.ts, lib/supervisor/export.ts, app/dashboard/supervisor/SupervisorAnalyticsView.tsx
// Tests: tests/api/supervisor-export.test.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { parsePeriod } from "@/lib/supervisor-analytics";
import { loadSupervisorOverview, OVERVIEW_ROLES } from "@/lib/supervisor/overview";
import { overviewCsv } from "@/lib/supervisor/export";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!OVERVIEW_ROLES.includes(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const period = parsePeriod(request.nextUrl.searchParams.get("period"));
  try {
    // The same loader as the page: same centre scope, and money only where the screen would show it (D5).
    const now = new Date();
    const csv = overviewCsv(await loadSupervisorOverview(session, period), now);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="centre-overview-${period}-${now.toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error exporting centre overview:", error);
    return NextResponse.json({ error: "Could not export the report" }, { status: 500 });
  }
}

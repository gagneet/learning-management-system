// @featuretrace:assessor-queue — Promotion tests: the marking queue filtered to submitted promotion tests (same panes, rubric and release).
// Layer: router
// Data flow: auth() → MARKING_QUEUE_VIEW → loadQueue (kind PROMOTION) + loadTurnaround → AssessorQueue (title, no type pills) (centre-scoped)
// Related: app/dashboard/assessor/page.tsx, app/dashboard/assessor/AssessorQueue.tsx, lib/marking/load.ts
// The release records the mark and feedback; the level change itself stays with the promote flow (lib/marking/load.ts saveMark).
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { loadQueue, loadTurnaround, queueRowView } from "@/lib/marking/load";
import { queueKpis, typeCounts } from "@/lib/marking/queue";
import { visibleTo } from "@/lib/marking/ownership";
import { centreTimezone } from "@/lib/academic/route-helpers";
import AssessorQueue from "../AssessorQueue";

export default async function PromotionTestsPage({ searchParams }: { searchParams: Promise<{ item?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.MARKING_QUEUE_VIEW)) redirect("/dashboard");
  const sp = await searchParams;

  const [all, turnaround, timeZone] = await Promise.all([
    loadQueue(session.user.centerId),
    loadTurnaround(session.user.centerId, session.user.id),
    centreTimezone(session.user.centerId),
  ]);
  const tests = all.filter((i) => i.kind === "PROMOTION" && visibleTo(session.user.role, i.owner));
  const rows = tests.map((i) => queueRowView(i, session.user));

  return (
    <AssessorQueue
      title="Promotion tests"
      showFilters={false}
      emptyText="No promotion tests waiting. They appear here when a student submits one."
      rows={rows}
      counts={typeCounts(tests)}
      kpis={queueKpis(tests, turnaround)}
      type="Test"
      initialId={sp.item ?? null}
      canModerate={hasPermission(session, Permissions.MARK_MODERATE)}
      showOwner={session.user.role !== "ASSESSOR"}
      timeZone={timeZone}
    />
  );
}

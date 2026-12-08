// @featuretrace:assessor-queue — Assessor home: the centre's marking queue (list | preview | rubric), oldest first.
// Layer: router
// Data flow: auth() → MARKING_QUEUE_VIEW → loadQueue + loadTurnaround → visibleTo + queueRowView (owner, held by, may mark) → AssessorQueue (client) (centre-scoped)
// Related: app/dashboard/assessor/AssessorQueue.tsx
//          lib/marking/load.ts
//          lib/marking/queue.ts
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { loadQueue, loadTurnaround, queueRowView } from "@/lib/marking/load";
import { QUEUE_TYPES, queueKpis, typeCounts, type QueueType } from "@/lib/marking/queue";
import { visibleTo } from "@/lib/marking/ownership";
import { centreTimezone } from "@/lib/academic/route-helpers";
import AssessorQueue from "./AssessorQueue";

export default async function AssessorPage({ searchParams }: { searchParams: Promise<{ type?: string; item?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.MARKING_QUEUE_VIEW)) redirect("/dashboard");
  const sp = await searchParams;
  const type = QUEUE_TYPES.includes(sp.type as QueueType) ? (sp.type as QueueType) : null;

  const [loaded, turnaround, timeZone] = await Promise.all([
    loadQueue(session.user.centerId),
    loadTurnaround(session.user.centerId, session.user.id),
    centreTimezone(session.user.centerId),
  ]);
  // WF-11: an assessor sees the assessor's items; centre leaders see every item with its owner.
  const all = loaded.filter((i) => visibleTo(session.user.role, i.owner));
  const kpis = queueKpis(all, turnaround);
  const rows = (type ? all.filter((i) => i.type === type) : all).map((i) => queueRowView(i, session.user));

  return (
    <AssessorQueue
      rows={rows}
      counts={typeCounts(all)}
      kpis={kpis}
      type={type}
      initialId={sp.item ?? null}
      canModerate={hasPermission(session, Permissions.MARK_MODERATE)}
      showOwner={session.user.role !== "ASSESSOR"}
      timeZone={timeZone}
    />
  );
}

// @featuretrace:assessor-queue — Assessor home: the centre's marking queue (list | preview | rubric), oldest first.
// Layer: router
// Data flow: auth() → MARKING_QUEUE_VIEW → loadQueue + loadTurnaround → AssessorQueue (client) (centre-scoped)
// Related: app/dashboard/assessor/AssessorQueue.tsx
//          lib/marking/load.ts
//          lib/marking/queue.ts
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { loadQueue, loadTurnaround } from "@/lib/marking/load";
import { QUEUE_TYPES, queueKpis, typeCounts, type QueueType } from "@/lib/marking/queue";
import { rubricFor } from "@/lib/marking/rubrics";
import AssessorQueue, { type QueueRowView } from "./AssessorQueue";

export default async function AssessorPage({ searchParams }: { searchParams: Promise<{ type?: string; item?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.MARKING_QUEUE_VIEW)) redirect("/dashboard");
  const sp = await searchParams;
  const type = QUEUE_TYPES.includes(sp.type as QueueType) ? (sp.type as QueueType) : null;

  const [all, turnaround] = await Promise.all([loadQueue(session.user.centerId), loadTurnaround(session.user.centerId, session.user.id)]);
  const kpis = queueKpis(all, turnaround);
  const rows: QueueRowView[] = (type ? all.filter((i) => i.type === type) : all).map((i) => ({
    ...i,
    submittedAt: i.submittedAt.toISOString(),
    criteria: rubricFor(i.subject),
  }));

  return (
    <AssessorQueue
      rows={rows}
      counts={typeCounts(all)}
      kpis={kpis}
      type={type}
      initialId={sp.item ?? null}
      canModerate={hasPermission(session, Permissions.MARK_MODERATE)}
    />
  );
}

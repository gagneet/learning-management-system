// @featuretrace:assessor-queue — GET the centre's marking queue (optionally one type), with filter counts and KPIs.
// Layer: router
// Data flow: assessor page → GET /api/v1/marking-queue?type=Paper|Online|Test → loadQueue (visibleTo owner filter inside) + loadTurnaround → { items, counts, kpis } (centre-scoped)
// Related: lib/marking/load.ts
//          lib/marking/queue.ts
// Tests: tests/api/marking-queue.test.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { loadQueue, loadTurnaround } from "@/lib/marking/load";
import { QUEUE_TYPES, queueKpis, typeCounts, type QueueType } from "@/lib/marking/queue";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.MARKING_QUEUE_VIEW)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const centreId = session.user.centerId;
  const raw = request.nextUrl.searchParams.get("type");
  const type = QUEUE_TYPES.includes(raw as QueueType) ? (raw as QueueType) : null;
  // WF-11: an assessor gets the assessor's items; centre leaders get every item, each with its owner (filtered in loadQueue).
  const [all, turnaround] = await Promise.all([loadQueue(centreId, session.user.role), loadTurnaround(centreId, session.user.id)]);
  return NextResponse.json({
    items: type ? all.filter((i) => i.type === type) : all,
    counts: typeCounts(all),
    kpis: queueKpis(all, turnaround),
  });
}

// @featuretrace:people — R2-5b: hand a staff member's upcoming sessions and claimed marking to colleagues before they leave.
// Layer: router
// Data flow: POST { sessionsTo?, markingTo? } → familyRequest(STAFF_MANAGERS) → colleagues (same centre, active, right role)
//            → handOver (clashing sessions skipped and named) → auditUpdate (centre-scoped)
// Related: lib/staff-db.ts, app/api/v1/people/[id]/route.ts, app/admin/users/[id]/page.tsx
// Tests: tests/api/staff.test.ts
import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { familyRequest } from "@/lib/people-db";
import { isStaffRole, STAFF_MANAGERS } from "@/lib/staff";
import { handOver } from "@/lib/staff-db";

/** Who can take sessions (tutor-led) and marking. */
const TAKES: Record<"sessionsTo" | "markingTo", readonly Role[]> = {
  sessionsTo: ["TEACHER", "CENTER_SUPERVISOR", "CENTER_ADMIN"],
  markingTo: ["TEACHER", "ASSESSOR", "CENTER_SUPERVISOR", "CENTER_ADMIN"],
};

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await familyRequest(request, STAFF_MANAGERS);
  if ("res" in r) return r.res;
  const { user, body } = r.ok;
  const { id } = await params;

  const from = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true, centerId: true } });
  if (!from || from.centerId !== user.centerId || !isStaffRole(from.role)) return NextResponse.json({ error: "Staff member not found." }, { status: 404 });

  const targets: { sessionsTo?: string; markingTo?: string } = {};
  for (const key of ["sessionsTo", "markingTo"] as const) {
    const to = body[key];
    if (to === undefined || to === null || to === "") continue;
    if (typeof to !== "string" || to === from.id) return NextResponse.json({ error: "Pick a colleague to take them." }, { status: 400 });
    const c = await prisma.user.findUnique({ where: { id: to }, select: { id: true, role: true, centerId: true, deactivatedAt: true } });
    if (!c || c.centerId !== user.centerId || c.deactivatedAt || !TAKES[key].includes(c.role)) {
      return NextResponse.json({ error: key === "sessionsTo" ? "Sessions go to an active tutor in your centre." : "Marking goes to an active tutor or assessor in your centre." }, { status: 400 });
    }
    targets[key] = to;
  }
  if (!targets.sessionsTo && !targets.markingTo) return NextResponse.json({ error: "Pick who takes the sessions or the marking." }, { status: 400 });

  // One transaction: the handover lands whole or not at all.
  const result = await prisma.$transaction((tx) => handOver(tx, { fromId: from.id, centreId: from.centerId, ...targets, now: new Date() }), { timeout: 30_000 });
  await auditUpdate(
    user.id, user.name ?? "", user.role, "User", from.id,
    { holds: "upcoming sessions and claimed marking" },
    { handedOver: { ...targets, ...result.moved }, skipped: result.skipped.map((s) => s.id) },
    from.centerId, clientIp(request),
  );
  return NextResponse.json(result);
}

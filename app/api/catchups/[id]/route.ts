import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { CatchUpStatus, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { awardBadgesFor } from "@/lib/rewards/badges";
import { allowedCatchUpMoves } from "@/components/catchups/transitions";

const STAFF_ROLES: string[] = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "TEACHER"];
const MAX_RESOURCES = 20;

/**
 * PATCH /api/catchups/[id]
 * Student (own package): { status }
 * Staff in the centre (teachers: sessions they tutor): { status?, notes?, resources? }
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  const { id } = await params;

  let body: { status?: unknown; notes?: unknown; resources?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const pkg = await prisma.catchUpPackage.findUnique({
    where: { id },
    select: { id: true, studentId: true, centreId: true, status: true, notes: true, resources: true, session: { select: { tutorId: true } } },
  });
  if (!pkg) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isStaff = STAFF_ROLES.includes(user.role);
  const allowed = isStaff
    ? (user.role === "SUPER_ADMIN" || pkg.centreId === user.centerId) &&
      (user.role !== "TEACHER" || pkg.session.tutorId === user.id)
    : user.role === "STUDENT" && pkg.studentId === user.id;
  if (!allowed) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const data: { status?: CatchUpStatus; completedAt?: Date | null; notes?: string | null; resources?: object[] } = {};

  if (body.status !== undefined) {
    const next = body.status as CatchUpStatus;
    if (!Object.values(CatchUpStatus).includes(next) || !allowedCatchUpMoves(pkg.status, isStaff).includes(next)) {
      return NextResponse.json({ error: `Cannot move from ${pkg.status} to ${String(body.status)}` }, { status: 400 });
    }
    data.status = next;
    data.completedAt = next === "COMPLETED" ? new Date() : null;
  }

  if (body.notes !== undefined || body.resources !== undefined) {
    if (!isStaff) return NextResponse.json({ error: "Only staff can edit notes and resources" }, { status: 403 });
    if (body.notes !== undefined) {
      if (body.notes !== null && (typeof body.notes !== "string" || body.notes.length > 2000)) {
        return NextResponse.json({ error: "notes must be a string up to 2000 characters" }, { status: 400 });
      }
      data.notes = (body.notes as string | null)?.trim() || null;
    }
    if (body.resources !== undefined) {
      const list = body.resources;
      if (!Array.isArray(list) || list.length > MAX_RESOURCES) {
        return NextResponse.json({ error: `resources must be an array of up to ${MAX_RESOURCES} items` }, { status: 400 });
      }
      const cleaned = [];
      for (const r of list as { title?: unknown; url?: unknown; type?: unknown }[]) {
        const title = typeof r?.title === "string" ? r.title.trim().slice(0, 200) : "";
        const url = typeof r?.url === "string" ? r.url.trim() : "";
        if (!/^https?:\/\//i.test(url) || url.length > 2000) {
          return NextResponse.json({ error: "Each resource needs an http(s) url" }, { status: 400 });
        }
        cleaned.push({ title: title || url, url, type: typeof r.type === "string" ? r.type.slice(0, 50) : "LINK" });
      }
      data.resources = cleaned;
    }
  }

  if (Object.keys(data).length === 0) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  // Conditional on the status we validated against, so concurrent edits can't skip a transition.
  const { count } = await prisma.catchUpPackage.updateMany({ where: { id, status: pkg.status }, data });
  if (count === 0) return NextResponse.json({ error: "Package changed; reload and try again" }, { status: 409 });

  await auditUpdate(
    user.id,
    user.name || user.email || "Unknown",
    user.role as Role,
    "CatchUpPackage",
    id,
    { status: pkg.status, notes: pkg.notes, resources: pkg.resources },
    data,
    pkg.centreId,
    clientIp(request)
  );

  // R2-6: finished by its due date earns the catch-up badge.
  if (data.status === "COMPLETED") await awardBadgesFor(pkg.studentId, pkg.centreId);

  const updated = await prisma.catchUpPackage.findUnique({ where: { id } });
  return NextResponse.json({ success: true, data: updated });
}

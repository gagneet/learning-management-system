// @featuretrace:tutoring-plan — Change one plan item: students start/finish their own work; the tutor edits, reorders, skips.
// Layer: router
// Data flow: student workspace / tutor console → PATCH /api/academic/plan-items/[id] → SessionPlanItem + recordWork + audit (centre-scoped)
// Related: lib/tutoring/plan.ts
//          lib/tutoring/work-record.ts
// Table: SessionPlanItem
// Tests: tests/api/tutoring-plan-routes.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { PlanItemKind, PlanItemStatus, type Prisma, type Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { isOneOf, tenancyErrorResponse } from "@/lib/academic/route-helpers";
import { canTransition } from "@/lib/tutoring/plan";
import { recordWork } from "@/lib/tutoring/work-record";
import { ENDED_FOR_STUDENT } from "@/lib/tutoring/session-end";

const STAFF: readonly string[] = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "TEACHER"];
const STUDENT_KINDS: readonly PlanItemKind[] = ["COMPUTER", "WRITTEN"];
const bad = (error: string, status = 400): NextResponse => NextResponse.json({ error }, { status });

class Conflict extends Error {}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user) return bad("Unauthorized", 401);
  const { user } = session;
  const { id } = await params;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
    preventCentreIdInjection(body);
  } catch (error) {
    return tenancyErrorResponse(error) ?? bad("Invalid JSON");
  }

  const { status, kind, title, plannedMinutes, move } = body;
  if (status !== undefined && !isOneOf(Object.values(PlanItemStatus), status)) return bad("Invalid status");
  if (kind !== undefined && !isOneOf(Object.values(PlanItemKind), kind)) return bad("Invalid kind");
  if (title !== undefined && (typeof title !== "string" || title.trim() === "" || title.length > 200)) return bad("Invalid title");
  if (plannedMinutes !== undefined && (!Number.isInteger(plannedMinutes) || (plannedMinutes as number) < 1 || (plannedMinutes as number) > 240)) {
    return bad("plannedMinutes must be 1–240");
  }
  if (move !== undefined && move !== "up" && move !== "down") return bad("move must be up or down");
  const isEdit = kind !== undefined || title !== undefined || plannedMinutes !== undefined || move !== undefined;
  if (status === undefined && !isEdit) return bad("Nothing to change");

  const item = await prisma.sessionPlanItem.findUnique({
    where: { id },
    include: { enrollment: { select: { studentId: true, endedAt: true, wrapUpAt: true, session: { select: { tutorId: true, status: true, centreId: true } } } } },
  });
  // Not visible to this user → 404 (do not reveal other students' or centres' plans)
  const { session: s, studentId } = item?.enrollment ?? { session: null, studentId: null };
  const isStudent = user.role === "STUDENT";
  const visible =
    item &&
    s &&
    (isStudent
      ? studentId === user.id
      : STAFF.includes(user.role) &&
        (user.role === "SUPER_ADMIN" || s.centreId === user.centerId) &&
        (user.role !== "TEACHER" || s.tutorId === user.id));
  if (!item || !s || !visible) return bad("Not found", 404);

  // WF-3d: once the wrap-up is saved, the plan is the record the outcome and carry-over were built from.
  if (s.status === "COMPLETED" && item.enrollment.wrapUpAt) return bad("The wrap-up is saved, so this plan can't change", 409);

  if (isStudent) {
    if (isEdit) return bad("Only the tutor can change the plan", 403);
    if (!STUDENT_KINDS.includes(item.kind)) return bad("The tutor marks tutor-led work", 403);
    if (s.status !== "LIVE") return bad("The session is not running", 409);
    if (item.enrollment.endedAt) return bad(ENDED_FOR_STUDENT, 409);
    // WF-7: "I've finished" on computer practice needs the practice handed in. Handing it in marks the item done itself;
    // the tutor can still mark it Done or Skip. Items with no exercise attached can be finished by the student.
    if (status === "DONE" && item.kind === "COMPUTER" && item.exerciseId) {
      const handedIn = await prisma.exerciseAttempt.findFirst({
        where: { studentId: user.id, exerciseId: item.exerciseId, sessionEnrollmentId: item.enrollmentId, status: { not: "IN_PROGRESS" } },
        select: { id: true },
      });
      if (!handedIn) return bad("Finish the practice and hand it in first. If you can't, ask your tutor.", 409);
    }
  }
  if (status !== undefined && !canTransition(item.status, status)) {
    return bad(`Cannot change ${item.status} to ${status}`, 409);
  }

  const now = new Date();
  const data: Prisma.SessionPlanItemUpdateManyMutationInput = {};
  if (status !== undefined) {
    data.status = status;
    if (status === "IN_PROGRESS") data.startedAt = item.startedAt ?? now;
    if (status === "DONE") data.completedAt = now;
    if (status === "TODO") Object.assign(data, { startedAt: null, completedAt: null });
  }
  if (kind !== undefined) data.kind = kind;
  if (typeof title === "string") data.title = title.trim();
  if (typeof plannedMinutes === "number") data.plannedMinutes = plannedMinutes;

  try {
    await prisma.$transaction(async (tx) => {
      // Conditional on the status we read, so a double click or a tutor/student race changes it once.
      const { count } = await tx.sessionPlanItem.updateMany({ where: { id, status: item.status }, data });
      if (count !== 1) throw new Conflict();

      if (move !== undefined || plannedMinutes !== undefined) {
        const items = await tx.sessionPlanItem.findMany({
          where: { enrollmentId: item.enrollmentId },
          select: { id: true, order: true, plannedMinutes: true },
          orderBy: { order: "asc" },
        });
        const at = items.findIndex((i) => i.id === id);
        const to = move === "up" ? at - 1 : move === "down" ? at + 1 : at;
        if (at >= 0 && to >= 0 && to < items.length) [items[at], items[to]] = [items[to], items[at]];
        let start = 0;
        for (const [n, i] of items.entries()) {
          await tx.sessionPlanItem.update({ where: { id: i.id }, data: { order: n + 1, startMinute: start } });
          start += i.plannedMinutes;
        }
      }

      if (status === "IN_PROGRESS" || status === "DONE") {
        await recordWork(tx, {
          enrollmentId: item.enrollmentId,
          type: status === "DONE" ? "PLAN_ACTIVITY_COMPLETED" : "PLAN_ACTIVITY_STARTED",
          activityId: id,
          details: { kind: item.kind, by: isStudent ? "STUDENT" : "TUTOR" },
        });
      }
    });
  } catch (error) {
    if (error instanceof Conflict) return bad("This item was changed by someone else; reload", 409);
    console.error("Error updating plan item:", error);
    return bad("Failed to update plan item", 500);
  }

  if (!isStudent) {
    await auditUpdate(
      user.id,
      user.name ?? "Unknown",
      user.role as Role,
      "SessionPlanItem",
      id,
      { status: item.status, kind: item.kind, title: item.title, plannedMinutes: item.plannedMinutes, order: item.order },
      { ...data, ...(move !== undefined ? { move } : {}) },
      item.centreId,
      clientIp(request),
    );
  }
  return NextResponse.json({ success: true });
}

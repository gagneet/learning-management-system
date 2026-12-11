// @featuretrace:reward-redemptions — AUD-ui-2 (+2b tutors): a prize chosen tells the desk and the student's tutors; handed out or turned down tells the student and parent.
// Layer: service
// Data flow: POST /api/v1/awards/[id]/redeem → tellDesk: REDEMPTION_WAITING to the centre's admins and supervisors + the student's own tutors (centre-scoped)
//            PATCH /api/v1/award-redemptions/[id] → redemptionWhere → parseDecision → flip + settle → tellFamily (student, parent; centre-scoped)
// Related: app/api/v1/award-redemptions/[id]/route.ts
//          app/api/v1/awards/[id]/redeem/route.ts
//          components/rewards/RewardsToHandOut.tsx (supervisor and tutor screens)
//          lib/tutor-students.ts (studentTutorWhere)
//          lib/notifications.ts (templates)
// Tests: tests/api/award-redemptions.test.ts
import type { Prisma, RedemptionStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { Permissions, rolesWith } from "@/lib/rbac";
import { createNotification } from "@/lib/notifications";
import { notifyAll } from "@/lib/notifications-db";
import { studentTutorWhere } from "@/lib/tutor-students";
import { studentReadWhere } from "@/lib/tutor-student-access";

export const REASON_MAX = 500;

export type Decision = { status: Exclude<RedemptionStatus, "PENDING">; notes: string | null };

/** Body of a decision: FULFILLED (note optional) or REJECTED (reason required, told to the student and parent). */
export function parseDecision(body: unknown): { ok: true; value: Decision } | { ok: false; error: string } {
  const b = body !== null && typeof body === "object" ? (body as Record<string, unknown>) : {};
  if (b.status !== "FULFILLED" && b.status !== "REJECTED") return { ok: false, error: "status must be FULFILLED or REJECTED" };
  if (b.notes !== undefined && b.notes !== null && typeof b.notes !== "string") return { ok: false, error: "notes must be text" };
  const notes = typeof b.notes === "string" && b.notes.trim() ? b.notes.trim() : null;
  if (notes && notes.length > REASON_MAX) return { ok: false, error: `Keep the reason under ${REASON_MAX} characters` };
  if (b.status === "REJECTED" && !notes) return { ok: false, error: "Say why, so the student knows" };
  return { ok: true, value: { status: b.status, notes } };
}

/**
 * The redemptions a user may see (and, with REWARD_REDEMPTION_DECIDE, decide). The ONE place the student filter lives: the
 * screens, GET and PATCH all use it. Super admin: every centre. Everyone else: the students studentReadWhere allows, so a
 * TEACHER sees the whole centre (owner, AUD-ui-2b) unless the centre keeps tutors to their own students (AUD-logic-3); a
 * student sees their own.
 */
export async function redemptionWhere(user: { id: string; role: Role | string; centerId: string }): Promise<Prisma.AwardRedemptionWhereInput> {
  if (user.role === "SUPER_ADMIN") return {};
  return { student: await studentReadWhere(user) };
}

/** The centre's desk roles told about every prize (SUPER_ADMIN belongs to no front desk; tutors are told only for their own students). */
const DESK_ROLES = rolesWith(Permissions.REWARD_REDEMPTION_DECIDE).filter((r) => r !== "SUPER_ADMIN" && r !== "TEACHER");

/**
 * A student chose a prize: tell the centre's active admins and supervisors, and the student's own tutors (not every tutor).
 * Settled for everyone told when it is decided. Never throws (the redemption is already saved).
 */
export async function tellDesk(r: { id: string; centreId: string; studentId: string; studentName: string; awardName: string; points: number }): Promise<number> {
  const staff = await prisma.user
    .findMany({
      where: { centerId: r.centreId, deactivatedAt: null, OR: [{ role: { in: DESK_ROLES } }, studentTutorWhere(r.studentId, r.centreId)] },
      select: { id: true, role: true },
    })
    .catch((e: unknown) => {
      console.error("Redemption desk lookup failed:", e);
      return [];
    });
  const data = { redemptionId: r.id, studentName: r.studentName, awardName: r.awardName, points: r.points };
  return notifyAll(staff.map((s) => createNotification("REDEMPTION_WAITING", s.id, { ...data, tutor: s.role === "TEACHER" })));
}

/** A redemption was decided: tell the student and their parent once. */
export async function tellFamily(
  r: { id: string; studentId: string; parentId: string | null; studentName: string; awardName: string; points: number },
  d: Decision,
): Promise<number> {
  const reason = d.notes ? (/[.!?]$/.test(d.notes) ? d.notes : `${d.notes}.`) : "";
  const data = { redemptionId: r.id, decision: d.status, studentName: r.studentName, awardName: r.awardName, points: r.points, reason };
  const rows = [createNotification("REDEMPTION_DECIDED", r.studentId, data)];
  if (r.parentId) rows.push(createNotification("CHILD_REDEMPTION_DECIDED", r.parentId, data));
  return notifyAll(rows);
}

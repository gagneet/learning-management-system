// @featuretrace:people — R2-5b: the staff rules (pure): who adds which role, which moves need an approval, who may approve.
// Layer: domain
// Data flow: actor role + target role → canAssignRole / roleChange / roleChangeBlock → staff routes and approvals (centre-scoped)
// Related: lib/staff-db.ts, app/api/v1/staff/route.ts, app/api/v1/people/[id]/route.ts, app/api/v1/people/[id]/invite/route.ts (accountBlock), app/api/governance/approvals/[id]/approve/route.ts
// Tests: tests/api/staff.test.ts
import type { Role } from "@prisma/client";
import { FAMILY_ROLES } from "@/lib/people";

export const STAFF_ROLES = ["TEACHER", "ASSESSOR", "FINANCE_ADMIN", "CENTER_SUPERVISOR", "CENTER_ADMIN"] as const satisfies readonly Role[];
export type StaffRole = (typeof STAFF_ROLES)[number];
/** Who adds and changes staff. */
export const STAFF_MANAGERS: readonly Role[] = ["SUPER_ADMIN", "CENTER_ADMIN"];
/** Days an upward role change waits for a decision. */
export const ROLE_CHANGE_DAYS = 7;

export const isStaffRole = (r: string): r is StaffRole => (STAFF_ROLES as readonly string[]).includes(r);

/** Higher = more authority. Tutor and assessor are peers; supervisor and finance admin are peers. */
const RANK: Record<StaffRole, number> = { TEACHER: 1, ASSESSOR: 1, FINANCE_ADMIN: 2, CENTER_SUPERVISOR: 2, CENTER_ADMIN: 3 };

/** A centre admin adds or moves staff to any staff role below their own; only a super admin makes a centre admin. */
export function canAssignRole(actor: Role, role: string): boolean {
  if (!isStaffRole(role)) return false;
  if (actor === "SUPER_ADMIN") return true;
  return actor === "CENTER_ADMIN" && role !== "CENTER_ADMIN";
}

/** "up" waits for someone else's approval; "down" (and a move between peers) applies at once. */
export function roleChange(from: StaffRole, to: StaffRole): "up" | "down" {
  return RANK[to] > RANK[from] ? "up" : "down";
}

/** Why `approver` may not decide this role change, or null when they may. */
export function roleChangeBlock(approver: { id: string; role: Role | string }, request: { requestedById: string; to: string }): string | null {
  if (approver.id === request.requestedById) return "You can't decide your own request.";
  if (request.to === "CENTER_ADMIN") return approver.role === "SUPER_ADMIN" ? null : "Only a super admin can make someone a centre admin.";
  return approver.role === "SUPER_ADMIN" || approver.role === "CENTER_ADMIN" ? null : "Only a centre admin can decide a role change.";
}

/** The role change an approval carries, or null when its metadata isn't one. */
export function roleChangeOf(metadata: unknown): { from: StaffRole; to: StaffRole; name: string } | null {
  if (!metadata || typeof metadata !== "object") return null;
  const { from, to, name } = metadata as Record<string, unknown>;
  return typeof from === "string" && typeof to === "string" && isStaffRole(from) && isStaffRole(to)
    ? { from, to, name: typeof name === "string" ? name : "" }
    : null;
}

/**
 * Why `actor` (already a family manager) may not manage `person`'s account (details, deactivation, invitation), or null.
 * Families: any family manager. Staff: a centre admin; another centre admin's account: a super admin; your own details are yours.
 */
export function accountBlock(actor: { id: string; role: Role }, person: { id: string; role: Role | string }): string | null {
  if ((FAMILY_ROLES as readonly string[]).includes(person.role)) return null;
  if (!isStaffRole(person.role)) return "This account can't be changed here.";
  if (!STAFF_MANAGERS.includes(actor.role)) return "Staff accounts are managed by a centre admin.";
  if (person.role === "CENTER_ADMIN" && actor.role !== "SUPER_ADMIN" && person.id !== actor.id) return "Only a super admin can change another centre admin's account.";
  return null;
}

// @featuretrace:area-guards — The role check for a whole dashboard area, run in its layout before the loading screen streams.
// Layer: service
// Data flow: auth() (request-cached) → role / permission of the area → session, or redirect /login · /dashboard (global)
// Related: app/dashboard/{student,parent,assessor,tutor,supervisor}/layout.tsx, lib/rbac.ts, tests/api/area-guards.test.ts
import type { Role } from "@prisma/client";
import type { Session } from "next-auth";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";

/**
 * Who may open anything in each area. Pages keep their own, often narrower, check (e.g. Tutor Home is tutors only);
 * this one runs first, in the area's layout, so a wrong role gets a real redirect instead of a loading screen first.
 */
export const AREAS = {
  student: (r: Role) => r === "STUDENT",
  parent: (r: Role) => r === "PARENT",
  tutor: (r: Role) => (["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "TEACHER", "ASSESSOR"] as Role[]).includes(r),
  supervisor: (r: Role) => (["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN", "TEACHER"] as Role[]).includes(r),
  assessor: (_r: Role, s: Session) => hasPermission(s, Permissions.MARKING_QUEUE_VIEW),
} satisfies Record<string, (role: Role, session: Session) => boolean>;

export type Area = keyof typeof AREAS;

export async function guardArea(area: Area): Promise<Session> {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!AREAS[area](session.user.role as Role, session)) redirect("/dashboard");
  return session;
}

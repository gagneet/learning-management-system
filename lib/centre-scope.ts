// @featuretrace:super-admin-scope — OPS-12: a super admin reads every centre on Fees, Transactions, Support Tickets and the
// Audit Log (centre column and ?centreId= filter), and picks one centre on Centre Settings and Today in the centre.
// Everyone else stays on their own centre; the URL can't move them.
// Layer: service
// Data flow: ?centreId= (URL only, never a body) → getCentreIdForQuery / known centres → page queries and settings writes
//            (centre-scoped; SUPER_ADMIN global)
// Related: lib/tenancy.ts, app/dashboard/supervisor/{fees,transactions,today,governance/audit}/page.tsx,
//          components/tickets/TicketListPage.tsx, app/admin/settings/page.tsx, app/api/academic/centre-settings/**
// Tests: tests/api/centre-scope.test.ts
import type { NextRequest } from "next/server";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { getCentreIdForQuery } from "@/lib/tenancy";

export interface CentreOption {
  id: string;
  name: string;
  timezone: string;
}

const isSuperAdmin = (session: Session | null) => session?.user?.role === "SUPER_ADMIN";

/** Every centre for a super admin, home centre first; nobody else gets a picker. */
export async function centreOptions(session: Session | null): Promise<CentreOption[]> {
  if (!isSuperAdmin(session)) return [];
  const centres = await prisma.center.findMany({ select: { id: true, name: true, timezone: true }, orderBy: { name: "asc" } });
  const home = session?.user.centerId;
  return [...centres.filter((c) => c.id === home), ...centres.filter((c) => c.id !== home)];
}

/**
 * The centre a list shows; undefined = every centre (a Prisma `centreId: undefined` doesn't filter).
 * SUPER_ADMIN: the requested centre when it is a known one, else every centre. Everyone else: their own centre.
 */
export function centreScope(session: Session | null, requested: string | undefined, known: readonly { id: string }[]): string | undefined {
  if (!isSuperAdmin(session)) return getCentreIdForQuery(session);
  return known.some((c) => c.id === requested) ? requested : undefined;
}

/** One centre for a picker page: the known centre asked for, else the home centre, else the first centre. */
export function pickedCentre(session: Session | null, requested: string | undefined, known: readonly { id: string }[]): string | undefined {
  return centreScope(session, requested, known) ?? (session?.user.centerId || known[0]?.id);
}

/**
 * The centre a settings write goes to: `?centreId=` (a super admin only, via getCentreIdForQuery) or the session's centre.
 * Null when a super admin names a centre that doesn't exist (the route answers 404).
 */
export async function writeCentreId(session: Session, request: NextRequest): Promise<string | null> {
  const centreId = getCentreIdForQuery(session, request.nextUrl.searchParams.get("centreId") || undefined);
  if (centreId === session.user.centerId) return centreId;
  const centre = await prisma.center.findUnique({ where: { id: centreId }, select: { id: true } });
  return centre?.id ?? null;
}


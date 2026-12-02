// @featuretrace:supervisor-money — D5: a centre switch that lets supervisors see money (KPIs, revenue chart, fees, transactions).
// Layer: service
// Data flow: Center.settings.supervisorCanSeeMoney → canViewCentreMoney(session) → supervisor overview, fees, invoices,
//            transactions, approvals and the shell's nav items (never a money tile whose link would refuse) (centre-scoped)
// Related: app/api/academic/centre-settings/supervisor-money/route.ts, app/admin/settings/page.tsx,
//          docs/research/ux-cards-lists-touch.md (D5)
// Tests: tests/api/supervisor-money.test.ts
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

/** Off unless the centre set it to exactly true (D5 default: supervisors see no dollar figures). */
export function readSupervisorMoney(centreSettings: unknown): boolean {
  return asRecord(centreSettings)?.supervisorCanSeeMoney === true;
}

export function parseSupervisorMoneyInput(input: unknown): { ok: true; value: boolean } | { ok: false; error: string } {
  const v = asRecord(input)?.supervisorCanSeeMoney;
  return typeof v === "boolean" ? { ok: true, value: v } : { ok: false, error: "supervisorCanSeeMoney must be true or false" };
}

/** The centre switch for one centre (no centre: off). */
export async function supervisorMoneyFor(centreId: string | null | undefined): Promise<boolean> {
  if (!centreId) return false;
  const centre = await prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } });
  return readSupervisorMoney(centre?.settings ?? null);
}

/**
 * Read access to the centre's invoices, payments and refunds: finance roles always; a supervisor only while their
 * centre has supervisorCanSeeMoney on. Read only: creating, approving and refunding keep their own permissions.
 */
export async function canViewCentreMoney(session: Session | null | undefined): Promise<boolean> {
  if (!session) return false;
  if (hasPermission(session, Permissions.FINANCE_INVOICE_VIEW_ALL)) return true;
  if (session.user.role !== "CENTER_SUPERVISOR") return false;
  return supervisorMoneyFor(session.user.centerId);
}

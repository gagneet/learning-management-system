// @featuretrace:finance-display — Aging buckets, status words, outstanding totals and (R2-3) derived overdue for the fees, transactions and parent payments pages.
// Pure functions over plain numbers (callers convert Decimal with .toNumber() first).
// Layer: domain
// Related: app/dashboard/supervisor/fees/page.tsx, app/dashboard/parent/payments/page.tsx, components/finance/format.ts
// Tests: tests/api/finance-display.test.ts

import type { Prisma } from "@prisma/client";

const DAY = 86_400_000;
/** Issued and not settled. OVERDUE is a legacy stored value (R2-3 derives overdue instead); it reads as SENT. */
export const UNPAID_STATUSES = ["SENT", "PARTIAL", "OVERDUE"] as const;
const UNPAID = new Set<string>(UNPAID_STATUSES);

export interface OverdueInput {
  status: string;
  balance: number;
  dueDate: Date;
}

/**
 * R2-3: overdue is never stored. An unpaid invoice with something owing is overdue once its due day has ended in the centre's
 * zone: `todayStart` = start of the centre's day (dayRangeInZone(now, tz).start), and due dates are centre midnight (WF-1).
 */
export const isOverdue = (inv: OverdueInput, todayStart: Date): boolean =>
  UNPAID.has(inv.status) && inv.balance > 0 && inv.dueDate.getTime() < todayStart.getTime();

/** The same rule as a query (fees "Overdue" filter, counts). */
export const overdueWhere = (todayStart: Date): Prisma.InvoiceWhereInput => ({
  status: { in: [...UNPAID_STATUSES] },
  balance: { gt: 0 },
  dueDate: { lt: todayStart },
});

/** An invoice status filter (fees list, invoices API): "OVERDUE" is derived by date; "SENT" includes legacy stored OVERDUE rows. */
export function invoiceStatusWhere(status: string, todayStart: Date): Prisma.InvoiceWhereInput {
  if (status === "OVERDUE") return overdueWhere(todayStart);
  if (status === "SENT") return { status: { in: ["SENT", "OVERDUE"] } };
  return { status: status as Prisma.InvoiceWhereInput["status"] };
}

/** Whole centre days past due: 0 until the due day ends, then at least 1 (rounded, so a 23 or 25 hour DST day is one day). */
export function daysPastDue(dueDate: Date, todayStart: Date): number {
  if (dueDate.getTime() >= todayStart.getTime()) return 0;
  return Math.max(1, Math.round((todayStart.getTime() - dueDate.getTime()) / DAY));
}

export type AgingKey = "current" | "d1_30" | "d31_60" | "d61_90" | "d90";

/** Days past due: `max` is inclusive; the last bucket is open-ended. */
export const AGING_BUCKETS: { key: AgingKey; label: string; max: number; color: string }[] = [
  { key: "current", label: "Not yet due", max: 0, color: "#2E7D4F" },
  { key: "d1_30", label: "1–30 days", max: 30, color: "#B7791F" },
  { key: "d31_60", label: "31–60 days", max: 60, color: "#C65A1E" },
  { key: "d61_90", label: "61–90 days", max: 90, color: "#C2362B" },
  { key: "d90", label: "90+ days", max: Infinity, color: "#8E1F17" },
];

export interface AgingRow {
  key: AgingKey;
  label: string;
  color: string;
  amount: number;
  count: number;
}

/** Unpaid balances (sent, part paid) grouped by how many centre days past due they are (`todayStart`: see isOverdue). */
export function agingBuckets(invoices: OverdueInput[], todayStart: Date): AgingRow[] {
  const rows: AgingRow[] = AGING_BUCKETS.map((b) => ({ key: b.key, label: b.label, color: b.color, amount: 0, count: 0 }));
  for (const inv of invoices) {
    if (!UNPAID.has(inv.status) || inv.balance <= 0) continue;
    const late = daysPastDue(inv.dueDate, todayStart);
    const i = AGING_BUCKETS.findIndex((b) => late <= b.max);
    rows[i].amount = Math.round((rows[i].amount + inv.balance) * 100) / 100;
    rows[i].count += 1;
  }
  return rows;
}

const LABELS: Record<string, string> = {
  SENT: "Due",
  PARTIAL: "Part paid",
  PAID: "Paid",
  OVERDUE: "Overdue",
  DRAFT: "Draft",
  CANCELLED: "Cancelled",
};

/** Plain words for an invoice / refund / plan status ("PARTIAL" → "Part paid", "IN_PROGRESS" → "In progress"). */
export function invoiceStatusLabel(status: string): string {
  if (LABELS[status]) return LABELS[status];
  const words = status.toLowerCase().replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The status shown for an invoice: overdue derived by date ("Overdue", "Part paid · overdue"); `key` picks the chip colour. */
export function invoiceDisplay(inv: OverdueInput, todayStart: Date): { key: string; label: string } {
  const base = inv.status === "OVERDUE" ? "SENT" : inv.status;
  if (!isOverdue(inv, todayStart)) return { key: base, label: invoiceStatusLabel(base) };
  return { key: "OVERDUE", label: base === "PARTIAL" ? "Part paid · overdue" : "Overdue" };
}

/** What is owed on issued invoices: drafts aren't billed yet and cancelled ones aren't owed. */
export function outstandingTotal(invoices: { status: string; balance: number }[]): number {
  const sum = invoices.filter((i) => i.status !== "CANCELLED" && i.status !== "DRAFT").reduce((s, i) => s + i.balance, 0);
  return Math.round(sum * 100) / 100;
}

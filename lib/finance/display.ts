// @featuretrace:finance-display — Aging buckets, status words and outstanding totals for the fees, transactions and parent payments pages.
// Pure functions over plain numbers (callers convert Decimal with .toNumber() first).
// Layer: shared
// Related: app/dashboard/supervisor/fees/page.tsx, app/dashboard/parent/payments/page.tsx, components/finance/format.ts
// Tests: tests/api/finance-display.test.ts

const DAY = 86_400_000;
const UNPAID = new Set(["SENT", "PARTIAL", "OVERDUE"]);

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

/** Unpaid balances (sent, part paid, overdue) grouped by how many whole days past due they are. */
export function agingBuckets(invoices: { dueDate: Date; balance: number; status: string }[], now: Date): AgingRow[] {
  const rows: AgingRow[] = AGING_BUCKETS.map((b) => ({ key: b.key, label: b.label, color: b.color, amount: 0, count: 0 }));
  for (const inv of invoices) {
    if (!UNPAID.has(inv.status) || inv.balance <= 0) continue;
    const late = Math.floor((now.getTime() - inv.dueDate.getTime()) / DAY);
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

/** What is owed on issued invoices: drafts aren't billed yet and cancelled ones aren't owed. */
export function outstandingTotal(invoices: { status: string; balance: number }[]): number {
  const sum = invoices.filter((i) => i.status !== "CANCELLED" && i.status !== "DRAFT").reduce((s, i) => s + i.balance, 0);
  return Math.round(sum * 100) / 100;
}

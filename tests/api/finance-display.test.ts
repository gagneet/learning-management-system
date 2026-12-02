// @featuretrace:finance-display — Aging buckets, status words and outstanding totals for the fees, transactions and parent payments pages.
// Layer: test
// Related: lib/finance/display.ts
import { agingBuckets, invoiceStatusLabel, outstandingTotal, AGING_BUCKETS } from "@/lib/finance/display";

const NOW = new Date("2026-12-02T10:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000);

describe("agingBuckets", () => {
  it("groups unpaid balances by days past due, in bucket order", () => {
    const rows = agingBuckets(
      [
        { dueDate: daysAgo(-5), balance: 100, status: "SENT" },
        { dueDate: daysAgo(10), balance: 50, status: "OVERDUE" },
        { dueDate: daysAgo(30), balance: 25, status: "PARTIAL" },
        { dueDate: daysAgo(45), balance: 10, status: "OVERDUE" },
        { dueDate: daysAgo(75), balance: 5, status: "OVERDUE" },
        { dueDate: daysAgo(200), balance: 1, status: "OVERDUE" },
      ],
      NOW,
    );
    expect(rows.map((r) => r.key)).toEqual(AGING_BUCKETS.map((b) => b.key));
    expect(rows.map((r) => r.amount)).toEqual([100, 75, 10, 5, 1]);
    expect(rows.map((r) => r.count)).toEqual([1, 2, 1, 1, 1]);
  });

  it("ignores paid, draft and cancelled invoices and zero balances", () => {
    const rows = agingBuckets(
      [
        { dueDate: daysAgo(40), balance: 99, status: "PAID" },
        { dueDate: daysAgo(40), balance: 99, status: "DRAFT" },
        { dueDate: daysAgo(40), balance: 99, status: "CANCELLED" },
        { dueDate: daysAgo(40), balance: 0, status: "OVERDUE" },
      ],
      NOW,
    );
    expect(rows.every((r) => r.amount === 0 && r.count === 0)).toBe(true);
  });
});

describe("invoiceStatusLabel", () => {
  it("turns enum values into plain words", () => {
    expect(invoiceStatusLabel("PAID")).toBe("Paid");
    expect(invoiceStatusLabel("PARTIAL")).toBe("Part paid");
    expect(invoiceStatusLabel("SENT")).toBe("Due");
    expect(invoiceStatusLabel("SOMETHING_ELSE")).toBe("Something else");
  });
});

describe("outstandingTotal", () => {
  it("sums balances of issued, not-cancelled invoices", () => {
    expect(outstandingTotal([
      { status: "SENT", balance: 10 },
      { status: "CANCELLED", balance: 99 },
      { status: "DRAFT", balance: 99 },
      { status: "PAID", balance: 0 },
      { status: "OVERDUE", balance: 5.5 },
    ])).toBe(15.5);
  });
});

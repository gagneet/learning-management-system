// @featuretrace:finance-display — Aging buckets, status words and outstanding totals for the fees, transactions and parent payments pages.
// Layer: test
// Related: lib/finance/display.ts
import { agingBuckets, daysPastDue, invoiceDisplay, invoiceStatusLabel, isOverdue, outstandingTotal, overdueWhere, AGING_BUCKETS } from "@/lib/finance/display";
import { dayRangeInZone, zonedTimeToUtc } from "@/lib/academic/timezone";

const NOW = new Date("2026-12-02T10:00:00Z");
// R2-3: lateness is counted from the start of the centre's day; due dates are stored as centre midnight (WF-1).
const TODAY = dayRangeInZone(NOW, "Australia/Sydney").start;
const daysAgo = (n: number) => new Date(TODAY.getTime() - n * 86_400_000);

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
      TODAY,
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
      TODAY,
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

describe("R2-3: overdue is derived from due date, balance and the centre's day", () => {
  const TZ = "Australia/Sydney";
  // Wed 2 Dec 2026, 21:00 Sydney; the centre's day started at 00:00 Sydney.
  const now = zonedTimeToUtc(2026, 11, 2, 21, 0, TZ);
  const today = dayRangeInZone(now, TZ).start;
  const due = (d: number) => zonedTimeToUtc(2026, 11, d, 0, 0, TZ);
  const inv = (over: Partial<{ status: string; balance: number; dueDate: Date }> = {}) => ({ status: "SENT", balance: 100, dueDate: due(1), ...over });

  it("negative: paid and cancelled are never overdue; nothing owed is never overdue; due today is not overdue until the day ends", () => {
    expect(isOverdue(inv({ status: "PAID", balance: 0 }), today)).toBe(false);
    expect(isOverdue(inv({ status: "CANCELLED" }), today)).toBe(false);
    expect(isOverdue(inv({ status: "DRAFT" }), today)).toBe(false);
    expect(isOverdue(inv({ balance: 0 }), today)).toBe(false);
    expect(isOverdue(inv({ balance: -20 }), today)).toBe(false); // credit larger than the balance
    expect(isOverdue(inv({ dueDate: due(2) }), today)).toBe(false);
    expect(isOverdue(inv({ dueDate: due(2) }), dayRangeInZone(zonedTimeToUtc(2026, 11, 3, 0, 1, TZ), TZ).start)).toBe(true);
  });

  it("positive: sent or part paid, one day past due → overdue, 1 day late", () => {
    expect(isOverdue(inv(), today)).toBe(true);
    expect(isOverdue(inv({ status: "PARTIAL" }), today)).toBe(true);
    expect(daysPastDue(due(1), today)).toBe(1);
    expect(daysPastDue(due(2), today)).toBe(0);
  });

  it("edge: a legacy stored OVERDUE row reads by its date like any other unpaid invoice", () => {
    expect(isOverdue(inv({ status: "OVERDUE", dueDate: due(3) }), today)).toBe(false);
    expect(invoiceDisplay(inv({ status: "OVERDUE", dueDate: due(3) }), today)).toEqual({ key: "SENT", label: "Due" });
  });

  it("edge: a due time that is not centre midnight still counts by day, and DST does not add a day", () => {
    expect(daysPastDue(new Date(today.getTime() - 3_600_000), today)).toBe(1);
    // Sydney leaves daylight saving on Sun 4 Apr 2027: that day has 25 hours.
    const after = dayRangeInZone(zonedTimeToUtc(2027, 3, 5, 9, 0, TZ), TZ).start;
    expect(daysPastDue(zonedTimeToUtc(2027, 3, 4, 0, 0, TZ), after)).toBe(1);
  });

  it("staff words: 'Overdue', 'Part paid · overdue', otherwise the status", () => {
    expect(invoiceDisplay(inv(), today)).toEqual({ key: "OVERDUE", label: "Overdue" });
    expect(invoiceDisplay(inv({ status: "PARTIAL" }), today)).toEqual({ key: "OVERDUE", label: "Part paid · overdue" });
    expect(invoiceDisplay(inv({ status: "PARTIAL", dueDate: due(9) }), today)).toEqual({ key: "PARTIAL", label: "Part paid" });
    expect(invoiceDisplay(inv({ status: "PAID", balance: 0 }), today)).toEqual({ key: "PAID", label: "Paid" });
  });

  it("the list filter and the count use the same rule", () => {
    expect(overdueWhere(today)).toEqual({ status: { in: ["SENT", "PARTIAL", "OVERDUE"] }, balance: { gt: 0 }, dueDate: { lt: today } });
  });

  it("the ageing chart agrees with isOverdue: due today is 'Not yet due', yesterday is 1–30 days", () => {
    const rows = agingBuckets([inv({ dueDate: due(2) }), inv()], today);
    expect(rows[0]).toMatchObject({ key: "current", count: 1 });
    expect(rows[1]).toMatchObject({ key: "d1_30", count: 1 });
  });
});

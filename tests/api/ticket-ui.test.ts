// @featuretrace:tickets — SLA escalation chip: escalated, past SLA, due within a day, or nothing; never colour alone.
// Layer: test
// Related: components/tickets/ticketUi.ts
import { slaChip } from "@/components/tickets/ticketUi";

const NOW = new Date("2026-12-02T10:00:00Z");
const hours = (h: number) => new Date(NOW.getTime() + h * 3_600_000);

describe("slaChip", () => {
  it("escalated tickets say so, whatever the clock", () => {
    expect(slaChip({ status: "ESCALATED", slaDueAt: hours(10), isOverdue: false }, NOW)?.label).toBe("Escalated");
  });
  it("past SLA when overdue or the deadline has passed", () => {
    expect(slaChip({ status: "OPEN", slaDueAt: hours(-1), isOverdue: false }, NOW)?.label).toBe("Past SLA");
    expect(slaChip({ status: "IN_PROGRESS", slaDueAt: hours(5), isOverdue: true }, NOW)?.label).toBe("Past SLA");
  });
  it("due soon inside 24 hours; nothing otherwise or once resolved", () => {
    expect(slaChip({ status: "OPEN", slaDueAt: hours(3), isOverdue: false }, NOW)?.label).toBe("Due soon");
    expect(slaChip({ status: "OPEN", slaDueAt: hours(48), isOverdue: false }, NOW)).toBeNull();
    expect(slaChip({ status: "RESOLVED", slaDueAt: hours(-5), isOverdue: true }, NOW)).toBeNull();
  });
});

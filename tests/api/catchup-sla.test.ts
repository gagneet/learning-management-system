// @featuretrace:catchup-sla — The tutor catch-up list's SLA chip: completed, overdue, 48 h start SLA, due soon.
// Layer: test
// Data flow: tests → lib/catchup-sla.ts (global)
// Related: lib/catchup-sla.ts
//          app/dashboard/tutor/catchups/page.tsx
import { catchupSla } from "@/lib/catchup-sla";

const now = new Date("2026-12-02T10:00:00Z");
const day = 86_400_000;
const at = (ms: number) => new Date(now.getTime() + ms);

describe("catchupSla", () => {
  it("completed work is done, whatever the dates", () => {
    expect(catchupSla({ status: "COMPLETED", dueDate: at(-3 * day), slaDueAt: at(-5 * day) }, now)).toMatchObject({ tone: "done", label: "Completed" });
  });
  it("past the due date (or marked OVERDUE by the nightly job) is overdue, with how long", () => {
    expect(catchupSla({ status: "PENDING", dueDate: at(-2 * day), slaDueAt: null }, now)).toMatchObject({ tone: "overdue", label: "Overdue 2 days" });
    expect(catchupSla({ status: "OVERDUE", dueDate: at(day), slaDueAt: null }, now)).toMatchObject({ tone: "overdue", label: "Overdue" });
  });
  it("not started after the 48 h SLA says so", () => {
    expect(catchupSla({ status: "PENDING", dueDate: at(3 * day), slaDueAt: at(-1000) }, now)).toMatchObject({ tone: "late", label: "Not started in 48 h" });
  });
  it("otherwise counts down to the due date", () => {
    expect(catchupSla({ status: "IN_PROGRESS", dueDate: at(3 * 60_000), slaDueAt: at(-1000) }, now)).toMatchObject({ tone: "soon", label: "Due today" });
    expect(catchupSla({ status: "PENDING", dueDate: at(day + 1000), slaDueAt: at(day) }, now)).toMatchObject({ tone: "soon", label: "Due in 2 days" });
    expect(catchupSla({ status: "PENDING", dueDate: at(5 * day), slaDueAt: at(day) }, now)).toMatchObject({ tone: "ok", label: "Due in 5 days" });
  });
});

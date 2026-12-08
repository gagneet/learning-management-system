// @featuretrace:catchup-sla — The tutor catch-up list's SLA chip: completed, overdue (by the centre's calendar day), 48 h start SLA, due soon.
// Layer: test
// Data flow: tests → lib/catchup-sla.ts (global)
// Related: lib/catchup-sla.ts
//          app/dashboard/tutor/catchups/page.tsx
import { catchupSla, catchupWorkWord } from "@/lib/catchup-sla";

const TZ = "Australia/Sydney";
// 9 pm Wed 2 Dec in Sydney (UTC+11)
const now = new Date("2026-12-02T10:00:00Z");
const day = 86_400_000;
const at = (ms: number) => new Date(now.getTime() + ms);

describe("catchupSla", () => {
  it("completed work is done, whatever the dates", () => {
    expect(catchupSla({ status: "COMPLETED", dueDate: at(-3 * day), slaDueAt: at(-5 * day) }, now, TZ)).toMatchObject({ tone: "done", label: "Completed" });
  });
  it("past its due day is overdue, counted in centre days", () => {
    expect(catchupSla({ status: "PENDING", dueDate: at(-2 * day), slaDueAt: null }, now, TZ)).toMatchObject({ tone: "overdue", label: "Overdue 2 days" });
    // 11 pm Tue 1 Dec Sydney: yesterday, even though under 24 h ago
    expect(catchupSla({ status: "PENDING", dueDate: new Date("2026-12-01T12:00:00Z"), slaDueAt: null }, now, TZ)).toMatchObject({ tone: "overdue", label: "Overdue 1 day" });
  });
  it("negative: not overdue during its due day, even once the due time has passed", () => {
    // 4 pm Wed 2 Dec Sydney: five hours ago, same centre day
    const sla = catchupSla({ status: "IN_PROGRESS", dueDate: new Date("2026-12-02T05:00:00Z"), slaDueAt: null }, now, TZ);
    expect(sla).toMatchObject({ tone: "soon", label: "Due today" });
  });
  it("a package marked OVERDUE (by the tutor's \"Mark overdue\", or the job) stays overdue on its due day", () => {
    expect(catchupSla({ status: "OVERDUE", dueDate: new Date("2026-12-02T05:00:00Z"), slaDueAt: null }, now, TZ)).toMatchObject({ tone: "overdue", label: "Overdue" });
    expect(catchupSla({ status: "OVERDUE", dueDate: at(3 * day), slaDueAt: null }, now, TZ)).toMatchObject({ tone: "overdue", label: "Overdue" });
  });
  it("edge: the centre's day, not the server's (UTC is still on 2 Dec at 2 am Sydney on 3 Dec)", () => {
    const early = new Date("2026-12-02T15:00:00Z"); // 2 am Thu 3 Dec Sydney
    expect(catchupSla({ status: "PENDING", dueDate: new Date("2026-12-02T12:00:00Z"), slaDueAt: null }, early, TZ).label).toBe("Overdue 1 day");
  });
  it("not started after the 48 h SLA says so", () => {
    expect(catchupSla({ status: "PENDING", dueDate: at(3 * day), slaDueAt: at(-1000) }, now, TZ)).toMatchObject({ tone: "late", label: "Not started in 48 h" });
  });
  it("otherwise counts down in centre days", () => {
    expect(catchupSla({ status: "IN_PROGRESS", dueDate: at(60 * 60_000), slaDueAt: at(-1000) }, now, TZ)).toMatchObject({ tone: "soon", label: "Due today" });
    expect(catchupSla({ status: "PENDING", dueDate: at(day + 1000), slaDueAt: at(day) }, now, TZ)).toMatchObject({ tone: "soon", label: "Due tomorrow" });
    expect(catchupSla({ status: "PENDING", dueDate: at(2 * day), slaDueAt: at(day) }, now, TZ)).toMatchObject({ tone: "soon", label: "Due in 2 days" });
    expect(catchupSla({ status: "PENDING", dueDate: at(5 * day), slaDueAt: at(day) }, now, TZ)).toMatchObject({ tone: "ok", label: "Due in 5 days" });
  });
});

describe("catchupWorkWord", () => {
  it("says how far the student got, and nothing the chip already says", () => {
    expect(catchupWorkWord("PENDING")).toBe("Not started");
    expect(catchupWorkWord("IN_PROGRESS")).toBe("In progress");
    expect(catchupWorkWord("COMPLETED")).toBeNull();
    expect(catchupWorkWord("OVERDUE")).toBeNull();
  });
});

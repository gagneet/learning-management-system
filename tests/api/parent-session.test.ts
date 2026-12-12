// @featuretrace:parent-session — WF-14: what a parent sees about one session: phase, attendance, the work, shared notes,
// the released report; the catch-up line before a session ends; when an absence report may be withdrawn; the ticket text.
// Layer: test
// Data flow: tests → lib/parent-session.ts, components/parent/ParentSessionDetail.tsx (renderToStaticMarkup) (centre-scoped)
// Related: lib/parent-session.ts
//          components/parent/ParentSessionDetail.tsx
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { catchUpLine, childDetail, parentPhase, sessionTicketText, withdrawCheck, type ChildInput } from "@/lib/parent-session";
import ParentSessionDetail from "@/components/parent/ParentSessionDetail";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

const TZ = "Australia/Sydney";
const NOW = new Date("2026-12-09T06:00:00Z"); // 5 pm Wed 9 Dec Sydney
const HOUR = 3_600_000;
const at = (h: number) => new Date(NOW.getTime() + h * HOUR);
const S = (over: Record<string, unknown> = {}) => ({ status: "COMPLETED" as const, startTime: at(-3), endTime: at(-2), duration: 60, ...over });

const child = (over: Partial<ChildInput> = {}): ChildInput => ({
  enrollmentId: "e1",
  studentId: "s1",
  name: "Jane Johnson",
  attendance: { status: "PRESENT", notes: null },
  planItems: [
    { title: "Lesson 4: Fractions", status: "DONE", ageLessonId: "L4" },
    { title: "Times tables practice", status: "TODO", ageLessonId: null },
  ],
  outcomes: [{ ageLessonId: "L4", outcome: "ADVANCE" }],
  notes: [{ content: "Great focus today.", tutorName: "John Teacher", createdAt: at(-2) }],
  report: null,
  ...over,
});

describe("parentPhase", () => {
  it("reads the session as a parent would", () => {
    expect(parentPhase(S({ status: "SCHEDULED", startTime: at(2), endTime: at(3) }), NOW)).toBe("upcoming");
    expect(parentPhase(S({ status: "LIVE", startTime: at(-0.5), endTime: at(0.5) }), NOW)).toBe("live");
    expect(parentPhase(S({ status: "SCHEDULED", startTime: at(-0.5), endTime: at(0.5) }), NOW)).toBe("live");
    expect(parentPhase(S(), NOW)).toBe("done");
    expect(parentPhase(S({ status: "CANCELLED" }), NOW)).toBe("cancelled");
    // WF-5: past its end and never started
    expect(parentPhase(S({ status: "SCHEDULED" }), NOW)).toBe("not-run");
  });
});

describe("childDetail", () => {
  it("positive: attendance, the work in plain words with what happens next, the shared notes", () => {
    const d = childDetail(child(), "done", TZ, "p1");
    expect(d.first).toBe("Jane");
    expect(d.attendance?.label).toBe("Attended");
    expect(d.work).toEqual([
      { title: "Lesson 4: Fractions", state: "Done", next: "Moves on to the next lesson next time." },
      { title: "Times tables practice", state: "Not reached", next: null },
    ]);
    expect(d.notes).toEqual([{ text: "Great focus today.", by: "John Teacher", when: "Wed 9 Dec" }]);
    expect(d.canWithdraw).toBe(false);
  });
  it("a released report replaces the work list (it is the reviewed family view)", () => {
    const d = childDetail(child({ report: { id: "r1", body: { attended: true, attendance: "Attended", lessons: [], stars: [] }, familyNote: "Well done" } }), "done", TZ, "p1");
    expect(d.report?.id).toBe("r1");
    expect(d.work).toEqual([]);
  });
  it("edge: a cancelled session and one that never ran say so, with no work or outcomes", () => {
    const c = childDetail(child(), "cancelled", TZ, "p1");
    expect(c.attendance?.label).toBe("Session cancelled");
    expect(c.work).toEqual([]);
    const n = childDetail(child({ attendance: null }), "not-run", TZ, "p1");
    expect(n.attendance?.label).toBe("Waiting for the centre to confirm");
    expect(n.work).toEqual([]);
  });
  it("upcoming: planned work, report or withdraw an absence", () => {
    const fresh = childDetail(child({ attendance: null, outcomes: [] }), "upcoming", TZ, "p1");
    expect(fresh).toMatchObject({ canReport: true, canWithdraw: false, attendance: null });
    expect(fresh.work.map((w) => w.state)).toEqual(["Planned", "Planned"]);
    const reported = childDetail(child({ attendance: { status: "ABSENT", notes: "Reported by parent: dentist", markedById: "p1" } }), "upcoming", TZ, "p1");
    expect(reported).toMatchObject({ canReport: false, canWithdraw: true, attendance: { label: "Absence reported" } });
    // negative: an absence the centre recorded is not the parent's to withdraw
    expect(childDetail(child({ attendance: { status: "ABSENT", notes: "Called in sick" } }), "upcoming", TZ, "p1").canWithdraw).toBe(false);
  });
});

describe("withdrawCheck", () => {
  const rec = { status: "ABSENT" as const, notes: "Reported by parent", markedById: "p1" };
  it("allowed for a parent-reported absence before the session starts", () => {
    expect(withdrawCheck({ status: "SCHEDULED", startTime: at(1) }, rec, NOW, "p1")).toEqual({ ok: true });
  });
  it("negative: 409 once the session has started, or for an absence the centre recorded, or with nothing reported", () => {
    expect(withdrawCheck({ status: "SCHEDULED", startTime: at(-0.1) }, rec, NOW, "p1")).toMatchObject({ ok: false, status: 409 });
    expect(withdrawCheck({ status: "LIVE", startTime: at(1) }, rec, NOW, "p1")).toMatchObject({ ok: false, status: 409 });
    expect(withdrawCheck({ status: "SCHEDULED", startTime: at(1) }, { status: "ABSENT", notes: "Sick (phone call)" }, NOW, "p1")).toMatchObject({ ok: false, status: 409 });
    expect(withdrawCheck({ status: "SCHEDULED", startTime: at(1) }, null, NOW, "p1")).toMatchObject({ ok: false, status: 409 });
  });
});

describe("catchUpLine", () => {
  const cu = (over: Record<string, unknown> = {}) => ({ status: "PENDING" as const, dueDate: at(24 * 7), session: S({ status: "SCHEDULED", startTime: at(2), endTime: at(3) }), ...over });
  it("before the session ends: will be ready after it (not 'is ready')", () => {
    expect(catchUpLine(cu(), NOW, TZ)).toBe("Catch-up for 9 Dec will be ready after the session.");
  });
  it("after: ready, with its due day; overdue says it was due", () => {
    expect(catchUpLine(cu({ session: S() }), NOW, TZ)).toBe("Catch-up for 9 Dec is ready, due 16 Dec.");
    expect(catchUpLine(cu({ status: "OVERDUE", dueDate: at(-24), session: S({ startTime: at(-24 * 8), endTime: at(-24 * 8 + 1) }) }), NOW, TZ)).toBe("Catch-up for 1 Dec was due 8 Dec.");
  });
});

describe("sessionTicketText", () => {
  it("names the child, the session and the tutor", () => {
    const t = sessionTicketText({ child: "Jane Johnson", title: "Maths", when: "Wed 9 Dec · 4:00 PM", tutor: "John Teacher" });
    expect(t.subject).toBe("Question about Jane's session on Wed 9 Dec · 4:00 PM");
    expect(t.context).toBe('About Jane Johnson\'s session "Maths" on Wed 9 Dec · 4:00 PM with John Teacher.');
  });
});

describe("ParentSessionDetail view", () => {
  const base = { id: "sess1", title: "Maths", when: "Wed 9 Dec · 2:00 PM", place: "In room", tutor: "John Teacher", phase: "done" as const };
  it("two children in one session: one section each, no other family's names", () => {
    const html = renderToStaticMarkup(
      createElement(ParentSessionDetail, {
        session: base,
        rows: [childDetail(child(), "done", TZ, "p1"), childDetail(child({ enrollmentId: "e2", studentId: "s2", name: "Sam Johnson", notes: [] }), "done", TZ, "p1")],
      }),
    );
    expect(html).toContain("Jane");
    expect(html).toContain("Sam");
    expect(html).toContain("Great focus today.");
    expect(html).toContain("Ask about this session");
    expect(html.match(/<section/g)?.length).toBeGreaterThanOrEqual(2);
  });
  it("a released report is shown inline", () => {
    const d = childDetail(child({ report: { id: "r1", body: { attended: true, attendance: "Attended", lessons: [{ title: "Lesson 4", done: 2, total: 2, score: 90, next: "Moves on to the next lesson next time." }], stars: [] }, familyNote: "Lovely work" } }), "done", TZ, "p1");
    const html = renderToStaticMarkup(createElement(ParentSessionDetail, { session: base, rows: [d] }));
    expect(html).toContain("Lovely work");
    expect(html).toContain("90% correct");
  });
  it("upcoming with a reported absence offers \"can come after all\"", () => {
    const d = childDetail(child({ attendance: { status: "ABSENT", notes: "Reported by parent", markedById: "p1" } }), "upcoming", TZ, "p1");
    const html = renderToStaticMarkup(createElement(ParentSessionDetail, { session: { ...base, phase: "upcoming" }, rows: [d] }));
    expect(html).toContain("Jane can come after all");
  });
});

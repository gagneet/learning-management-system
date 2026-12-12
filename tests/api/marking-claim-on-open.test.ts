// @featuretrace:assessor-queue — AUD-logic-1: only opening an item claims it (WF-11); showing the first row on load does not.
// Layer: test
// Data flow: AssessorQueue / TutorMarkingQueue render (effects run inline) → POST /api/v1/marking-queue/claim or not (centre-scoped)
// Related: app/dashboard/assessor/AssessorQueue.tsx
//          app/dashboard/tutor/marking/TutorMarkingQueue.tsx
import type { Mock } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AssessorQueue from "@/app/dashboard/assessor/AssessorQueue";
import TutorMarkingQueue from "@/app/dashboard/tutor/marking/TutorMarkingQueue";
import type { QueueRowView } from "@/lib/marking/load";
import type { TutorMarkRow } from "@/lib/marking/tutor-queue";

// Server rendering skips effects; run them inline so the claim fetch is observable.
vi.mock("react", async (orig) => {
  const React = await orig<typeof import("react")>();
  return { ...React, useEffect: (fn: () => void) => { fn(); } };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }), usePathname: () => "/" }));

const fetchMock: Mock = vi.fn(async () => new Response("{}", { status: 200 }));
const claims = () => fetchMock.mock.calls.filter(([url]) => url === "/api/v1/marking-queue/claim").map(([, init]) => JSON.parse((init as RequestInit).body as string) as { itemId: string });

beforeEach(() => {
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});

const qRow = (id: string, extra: Partial<QueueRowView> = {}): QueueRowView => ({
  kind: "PAPER", id, type: "Paper", studentId: "s1", studentName: "Sam", title: "Persuasive paragraph", meta: "", subject: "ENGLISH",
  submittedAt: new Date().toISOString(), tutorName: null, draft: null, owner: "ASSESSOR", criteria: [], heldBy: null, canMark: true, claimOnOpen: true,
  ...extra,
});
const assessor = (rows: QueueRowView[], initialId: string | null) => renderToStaticMarkup(createElement(AssessorQueue, {
  rows, counts: { All: rows.length, Paper: rows.length, Online: 0, Test: 0 }, kpis: { waiting: rows.length, pastSla: 0, medianTurnaroundHours: null, markedThisWeek: 0 },
  type: null, initialId, canModerate: false, showOwner: false, timeZone: "Australia/Sydney",
}));

describe("Assessor Home: claim on open", () => {
  it("neg: loading the queue shows the first item but claims nothing", () => {
    const html = assessor([qRow("p1"), qRow("p2")], null);
    expect(html).toContain("Persuasive paragraph");
    expect(claims()).toEqual([]);
  });

  it("pos: opening an item by link (?item=) claims that item", () => {
    assessor([qRow("p1"), qRow("p2")], "p2");
    expect(claims()).toEqual([expect.objectContaining({ itemId: "p2" })]);
  });

  it("edge: a link to an item no longer in the queue claims nothing", () => {
    assessor([qRow("p1")], "gone");
    expect(claims()).toEqual([]);
  });

  it("edge: an opened item the viewer doesn't claim (not the owner role) stays unclaimed", () => {
    assessor([qRow("p1", { claimOnOpen: false })], "p1");
    expect(claims()).toEqual([]);
  });
});

const tRow = (id: string): TutorMarkRow => ({
  kind: "homework", id, studentId: "s1", studentName: "Sam", title: "Fractions", meta: "", subject: "MATHEMATICS", strand: null, heldBy: null,
  submittedAt: new Date().toISOString(), work: [], homework: { maxScore: 10, score: null, feedback: null, status: "SUBMITTED", dueDate: null, courseTitle: null },
});
const tutor = (rows: TutorMarkRow[], initialKey: string | null) => renderToStaticMarkup(createElement(TutorMarkingQueue, {
  header: null, filters: [], current: "all", rows, initialKey, emptyText: "Nothing to mark", timeZone: "Australia/Sydney",
}));

describe("Tutor marking queue: claim on open", () => {
  it("neg: loading the queue claims nothing", () => {
    tutor([tRow("h1"), tRow("h2")], null);
    expect(claims()).toEqual([]);
  });

  it("pos: opening an item by link claims it", () => {
    tutor([tRow("h1"), tRow("h2")], "homework:h2");
    expect(claims()).toEqual([expect.objectContaining({ itemId: "h2" })]);
  });
});

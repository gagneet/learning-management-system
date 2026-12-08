// @featuretrace:parent-assessment — Year levels & progress (template C): one h1 (the child), per-subject cards, stars, never XP or ranks.
// Layer: test
// Related: app/dashboard/parent/assessment/ParentAssessmentView.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ParentAssessmentView, type ParentAssessmentData } from "@/app/dashboard/parent/assessment/ParentAssessmentView";

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard/parent/assessment", useRouter: () => ({ refresh: vi.fn() }) }));

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

function data(over: Partial<ParentAssessmentData> = {}): ParentAssessmentData {
  return {
    child: { name: "Aarav Patel", meta: "Age 10 · Year 4–5" },
    subjects: [
      {
        id: "p1", subject: "MATHEMATICS", name: "Numeracy", level: "Year 5", expected: "Age-expected: Year 5", tag: "on", done: 20, next: "5 lessons to the next level test", ready: false,
        started: "Started at Year 4 on 3 Feb 2026",
        lessons: [{ id: "l1", number: 1, title: "Place value", status: "Marked", score: 92, when: "4 Feb 2026", feedback: null }],
        tests: [{ id: "t1", title: "Year 4 level test", score: 88, outcome: "Promoted", promotedTo: "Year 5", when: "1 Jun 2026" }],
        history: [{ id: "h1", change: "Promoted", from: "Year 4", to: "Year 5", when: "1 Jun 2026", reason: null }],
      },
      {
        id: "p2", subject: "READING", name: "Reading", level: "Year 4", expected: null, tag: null, done: 25, next: "Ready for the next level test", ready: true,
        started: null, lessons: [], tests: [], history: [],
      },
    ],
    stars: { total: 3, recent: [{ id: "s1", label: "Great effort", tutor: "Priya Sharma", when: "1 Dec 2026", note: "Kept going on tricky fractions." }] },
    ...over,
  };
}

describe("ParentAssessmentView", () => {
  it("names the child in the one h1 and shows each subject with its Year level", () => {
    const html = renderToStaticMarkup(h(ParentAssessmentView, { d: data() }));
    expect((html.match(/<h1\b/g) ?? []).length).toBe(1);
    expect(html).toMatch(/<h1[^>]*>Aarav Patel<\/h1>/);
    expect(html).toContain("Assessment progress");
    const t = text(html);
    expect(t).toContain("Numeracy");
    expect(t).toContain("Year 5");
    expect(t).toContain("On track");
    expect(t).toContain("Ready for the next level test");
    expect(html.match(/data-testid="level-label"/g)?.length).toBeGreaterThanOrEqual(4);
  });

  it("shows lessons, level tests and history, and the tutor stars", () => {
    const t = text(renderToStaticMarkup(h(ParentAssessmentView, { d: data() })));
    expect(t).toContain("Place value");
    expect(t).toContain("92%");
    expect(t).toContain("Year 4 level test");
    expect(t).toContain("Started at Year 4");
    expect(t).toContain("Tutor stars");
    expect(t).toContain("Great effort");
  });

  it("WF-12: a move back after a promotion is listed as a level change, without a made-up date", () => {
    const base = data().subjects[0];
    const s = {
      ...base,
      level: "Year 4",
      history: [{ id: "current", change: "Moved back", from: "Year 5", to: "Year 4", when: null, reason: "Changed by the centre" }, ...base.history],
    };
    const t = text(renderToStaticMarkup(h(ParentAssessmentView, { d: data({ subjects: [s] }) })));
    expect(t).toContain("Moved back Year 5 → Year 4");
    expect(t).toContain("Changed by the centre");
  });

  it("never shows XP or ranks, and handles a child with no placements", () => {
    const t = text(renderToStaticMarkup(h(ParentAssessmentView, { d: data({ subjects: [], stars: null }) })));
    expect(t).not.toMatch(/\bXP\b|\brank/i);
    expect(t).toContain("No Year levels yet");
  });
});

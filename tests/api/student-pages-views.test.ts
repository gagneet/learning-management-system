// @featuretrace:student-pages — Student list/detail pages render from their views: one h1, the tier's layout, honest links, no emoji.
// Layer: test
// Related: components/student-pages/*, components/templates/ListPage.tsx (young audience)
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import SessionsView, { type UpcomingRow } from "@/components/student-pages/SessionsView";
import HomeworkView, { type HomeworkViewRow } from "@/components/student-pages/HomeworkView";
import HelpRequestRows from "@/components/student-pages/HelpRequestRows";
import GoalsView from "@/components/student-pages/GoalsView";
import GoalActions from "@/app/dashboard/student/goals/GoalActions";
import CatchUpsView from "@/components/student-pages/CatchUpsView";
import CatchUpPlayerView, { catchUpGoals } from "@/components/student-pages/CatchUpPlayerView";
import AssessmentView, { type SubjectMap } from "@/components/student-pages/AssessmentView";
import { ListPage } from "@/components/templates";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const EMOJI = /\p{Extended_Pictographic}/u;

describe("ListPage young audience (template change, backward compatible)", () => {
  it("ages 5–8 get the young padding and the 48 px title; default stays staff", () => {
    const young = renderToStaticMarkup(h(ListPage, { title: "Goals", audience: "young" }, "x"));
    expect(young).toContain("sm:px-12");
    expect(young).toContain("sm:text-[48px]");
    expect(renderToStaticMarkup(h(ListPage, { title: "Goals" }, "x"))).toContain("sm:px-8");
  });
});

describe("SessionsView", () => {
  const row = (over: Partial<UpcomingRow> = {}): UpcomingRow => ({
    id: "s1", title: "Maths", subtitle: "Fractions", tutorName: "Ms Priya", timeText: "4:00 pm", minutes: 60,
    place: "online", location: null, live: false, join: null, joinOpensText: "Join opens at 3:55 pm", ...over,
  });
  it("positive: days, place chip, plan link; Join only when open", () => {
    const html = renderToStaticMarkup(
      h(SessionsView, {
        audience: "student",
        upcoming: [{ key: "2026-12-02", label: "Today", items: [row({ join: { href: "/dashboard/tutor/sessions/s1/video", external: false, label: "Join video" } }), row({ id: "s2", place: "room", location: "Room 2", joinOpensText: null })] }],
        past: [{ id: "p1", title: "Reading", subtitle: "Tutoring session", tutorName: "Ms Priya", whenText: "Yesterday · 4:00 pm", attendance: "Present" }],
      }),
    );
    expect(count(html, /<h1\b/g)).toBe(1);
    for (const t of ["Upcoming Sessions", "Past Sessions", "Today", "Online", "In room · Room 2", "Join video", "Present"]) expect(text(html)).toContain(t);
    expect(html).toContain('href="/dashboard/student/session/s1"');
    expect(count(html, /Join video/g)).toBe(1);
    expect(EMOJI.test(html)).toBe(false);
  });
  it("negative: before the join window only the 'opens at' text shows", () => {
    const html = renderToStaticMarkup(h(SessionsView, { audience: "student", upcoming: [{ key: "k", label: "Tomorrow", items: [row()] }], past: [] }));
    expect(html).not.toContain("/video");
    expect(text(html)).toContain("Join opens at 3:55 pm");
    expect(text(html)).toContain("No past sessions yet");
  });
});

describe("HomeworkView", () => {
  const hw: HomeworkViewRow = {
    id: "h1", title: "Fractions practice", subtitle: "Maths · 2 exercises", open: true, pct: 50, progressText: "1 of 2 done",
    dueText: "Due tomorrow", tone: "soon", href: "/dashboard/student/exercises/e2?homework=h1", feedback: null, actionLabel: "continue",
  };
  it("tabs are links in the URL with counts; the active one is marked", () => {
    const html = renderToStaticMarkup(h(HomeworkView, { audience: "student", tab: "todo", counts: { todo: 1, marked: 3 }, rows: [hw] }));
    expect(html).toMatch(/<a aria-current="true"[^>]*href="\/dashboard\/student\/homework">To do \(1\)/);
    expect(html).toMatch(/href="\/dashboard\/student\/homework\?status=GRADED"[^>]*>Marked \(3\)/);
    expect(html).toContain('href="/dashboard/student/exercises/e2?homework=h1"');
    expect(text(html)).toContain("Due tomorrow");
  });
  it("marked rows show the tutor's comment; empty tabs say so", () => {
    const marked = renderToStaticMarkup(h(HomeworkView, { audience: "student", tab: "marked", counts: { todo: 0, marked: 1 }, rows: [{ ...hw, feedback: "Great work", open: false }] }));
    expect(text(marked)).toContain("Your tutor says: Great work");
    const empty = renderToStaticMarkup(h(HomeworkView, { audience: "student", tab: "todo", counts: { todo: 0, marked: 0 }, rows: [] }));
    expect(text(empty)).toContain("No homework to do right now.");
  });
});

describe("HelpRequestRows", () => {
  it("open and closed are separate labelled regions; each title opens the detail page", () => {
    const html = renderToStaticMarkup(
      h(HelpRequestRows, {
        requests: [
          { id: "a", message: "Question 3", status: "ACKNOWLEDGED", responseText: null, whenText: "Today · 4:05 pm", session: null, exercise: { id: "e", title: "Fractions" } },
          { id: "b", message: null, status: "CANCELLED", responseText: "OK", whenText: "Yesterday · 4:00 pm", session: null, exercise: null },
        ],
      }),
    );
    expect(html).toMatch(/<section aria-labelledby="open-requests"/);
    expect(text(html)).toContain("Open requests (1)");
    expect(text(html)).toContain("Closed (1)");
    expect(text(html)).toContain("Tutor on the way");
    expect(html).toContain('href="/dashboard/student/help/b"');
    expect(text(html)).toContain("Asked for help");
  });
});

describe("GoalsView", () => {
  const goals = [
    { id: "g1", text: "Times tables", category: "ACADEMIC", achieved: false, dueText: "By 20 Dec", tone: "normal" as const, targetKey: "2026-12-20" },
    { id: "g2", text: "Read a book", category: null, achieved: true, dueText: "Achieved 20 Nov", tone: "done" as const, targetKey: null },
  ];
  it("under 14: tutor-set goals, an achieved meter, no form", () => {
    const html = renderToStaticMarkup(h(GoalsView, { audience: "student", canCreate: false, goals }));
    expect(html).toMatch(/role="meter"[^>]*aria-label="Goals achieved"/);
    expect(text(html)).toContain("1 of 2 goals achieved");
    expect(text(html)).toContain("Ask your tutor");
    expect(html).not.toContain("<form");
  });
  it("14+: the form slot renders", () => {
    const html = renderToStaticMarkup(h(GoalsView, { audience: "student", canCreate: true, goals: [], form: h("form", null, "f") }));
    expect(html).toContain("<form>f</form>");
    expect(text(html)).toContain("No goals yet. Set your first one above.");
  });
  it("R2-7: each goal gets its actions; the tick names the goal; done goals offer undo, not edit; under 14 no edit or remove", () => {
    const row = (canEdit: boolean) => (g: (typeof goals)[number]) =>
      h(GoalActions, { id: g.id, text: g.text, achieved: g.achieved, targetKey: g.targetKey, todayKey: "2026-12-09", canEdit });
    const html = renderToStaticMarkup(h(GoalsView, { audience: "student", canCreate: true, goals, actions: row(true) }));
    expect(html).toContain(`aria-label="Mark &#x27;Times tables&#x27; as done"`);
    expect(html).toContain(`aria-label="Mark &#x27;Read a book&#x27; as not done"`);
    expect(html.match(/aria-label="Edit /g)).toHaveLength(1);
    expect(html.match(/aria-label="Remove /g)).toHaveLength(2);
    const young = renderToStaticMarkup(h(GoalsView, { audience: "young", canCreate: false, goals, actions: row(false) }));
    expect(young).not.toMatch(/aria-label="(Edit|Remove) /);
    expect(young).toContain("as done");
  });
});

describe("CatchUpsView", () => {
  const row = { id: "c1", title: "Maths", state: "late" as const, stateLabel: "Past due", dueText: "Was due 1 Dec", missedText: "Missed Wed 25 Nov" };
  it("9+: repair your week on top; rows link to the catch-up", () => {
    const html = renderToStaticMarkup(h(CatchUpsView, { audience: "student", rows: [row], run: { weeks: [{ label: "W1", state: "on" }, { label: "Fixed", state: "fixed" }], count: 2 } }));
    expect(text(html)).toContain("Repair your week");
    expect(text(html)).toContain("repaired with a catch-up");
    expect(html).toContain('href="/dashboard/student/catchups/c1"');
    // tests/catchup-pages.spec.ts: the page body never reads like an error page.
    expect(text(html)).not.toMatch(/Error|404|500/);
  });
  it("5–8: no weekly run; empty says all caught up", () => {
    const html = renderToStaticMarkup(h(CatchUpsView, { audience: "young", rows: [], run: null }));
    expect(text(html)).not.toContain("Repair your week");
    expect(text(html)).toContain("All caught up!");
  });
});

describe("CatchUpPlayerView", () => {
  it("wraps the missed lesson's plan; practice steps link to the exercise; one h1", () => {
    const html = renderToStaticMarkup(
      h(CatchUpPlayerView, {
        row: { id: "c1", title: "Maths", state: "todo", stateLabel: "To do", dueText: "Due Friday", missedText: "Missed Wed 25 Nov" },
        status: "PENDING",
        steps: [
          { id: "p1", kind: "COMPUTER", title: "Fractions quiz", minutes: 15, exerciseId: "e1" },
          { id: "p2", kind: "WRITTEN", title: "Worksheet", minutes: 10, exerciseId: null },
        ],
        notes: "Do page 4",
        resources: [{ title: "Video", url: "https://example.com/v" }],
        actions: h("button", null, "I've finished it"),
      }),
    );
    expect(count(html, /<h1\b/g)).toBe(1);
    expect(html).toContain('href="/dashboard/student/exercises/e1"');
    expect(count(html, /\/dashboard\/student\/exercises\//g)).toBe(1);
    expect(html).toContain('href="/dashboard/student/catchups"');
    expect(text(html)).toContain("Do page 4");
  });
  it("goals follow the status", () => {
    expect(catchUpGoals("COMPLETED").every((g) => g.state === "done")).toBe(true);
    expect(catchUpGoals("PENDING").map((g) => g.state)).toEqual(["done", "current", "todo"]);
  });
});

describe("AssessmentView", () => {
  const s: SubjectMap = {
    placementId: "pl1", subject: "MATHEMATICS", subjectName: "Maths", yearLabel: "Year 4", done: 2, total: 25, promotionNext: false,
    nextText: "23 lessons, then the promotion test", vs: { text: "−0.6 yrs", tone: "behind" }, promotion: "23 lessons, then the promotion test",
    lessons: [
      { id: "l1", lessonNumber: 1, title: "Place value", state: "done" },
      { id: "l2", lessonNumber: 2, title: "Adding", state: "done" },
      { id: "l3", lessonNumber: 3, title: "Subtracting", state: "next" },
    ],
  };
  it("9–13: bar, Year level, next lesson link and the lesson map; no comparison with age", () => {
    const html = renderToStaticMarkup(h(AssessmentView, { tier: "tier2", subjects: [s] }));
    expect(text(html)).toContain("My assessment progress");
    expect(text(html)).toContain("Maths · Year 4");
    expect(html).toMatch(/role="meter"[^>]*aria-label="Maths: lessons mastered"/);
    expect(html).toContain('href="/dashboard/student/assessment/pl1/lesson/l3"');
    expect(text(html)).toContain("Lesson 1: Place value, Mastered");
    expect(text(html)).not.toContain("yrs");
  });
  it("14+ sees how the level compares with their year", () => {
    expect(text(renderToStaticMarkup(h(AssessmentView, { tier: "tier3", subjects: [s] })))).toContain("−0.6 yrs vs your year");
  });
  it("5–8: stepping-stone path, one big next button, no lesson grid", () => {
    const html = renderToStaticMarkup(h(AssessmentView, { tier: "tier1", subjects: [s] }));
    expect(html).toContain('data-seg="current"');
    expect(html).toMatch(/<a[^>]*data-primary/);
    expect(html).not.toContain("<details");
  });
  it("edge: no placements", () => {
    expect(text(renderToStaticMarkup(h(AssessmentView, { tier: "tier2", subjects: [] })))).toContain("No placements yet");
  });
});

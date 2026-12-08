// @featuretrace:parent-overview — The parent dashboard view: one h1, Year levels only, shared notes, payments, no XP/ranks.
// Layer: test
// Related: app/dashboard/parent/ParentDashboardView.tsx
//          app/dashboard/parent/ChildPills.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ParentDashboardView, type ParentView } from "@/app/dashboard/parent/ParentDashboardView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const text = (html: string) =>
  html.replace(/<table class="sr-only">[\s\S]*?<\/table>/g, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

function view(over: Partial<ParentView> = {}): ParentView {
  return {
    child: { id: "c1", first: "Aarav" },
    kids: [
      { id: "c1", name: "Aarav Patel", sub: "age 10", initials: "AP", colour: "#0E7C86" },
      { id: "c2", name: "Mia Patel", sub: "age 6", initials: "MP", colour: "#2F62B8" },
    ],
    subjects: [
      { subject: "MATHEMATICS", name: "Numeracy", level: "Year 5", expected: "Age-expected: Year 5", tag: "on", done: 4, total: 6, next: "2 lessons to the next level test" },
      { subject: "READING", name: "Reading", level: "Year 4", expected: "Age-expected: Year 5", tag: "help", done: 3, total: 6, next: "3 lessons to the next level test" },
    ],
    chart: { subject: "Numeracy", labels: ["Term 1", "Term 2", "Term 3", "Term 4"], level: [4, 4, 5, 5], expected: [4, 5, 5, 5], min: 3, max: 6 },
    sessions: [
      { id: "e1", day: "Today", mode: "In room", title: "Maths · fractions", note: { text: "Aarav got 4 in a row on his own.", by: "Priya Sharma" }, tutor: "Priya Sharma" },
      { id: "e2", day: "Mon 30 Nov", mode: "Online", title: "Reading · inference", note: null, tutor: "Marcus Lee" },
    ],
    next: {
      when: "Mon 7 Dec · 4:00 PM",
      where: "Maths & Reading · Room 2 · Priya Sharma",
      mode: "In room",
      sessionId: "se1",
      canReport: true,
      reported: false,
      label: "Mon 7 Dec · 4:00 PM · Maths & Reading",
    },
    recognition: { label: "Great strategy", note: "Drew it out first and caught his own mistake.", by: "Priya Sharma", when: "Tuesday", term: "3 stars this term" },
    term: { attended: "11 / 12", homework: "7 / 8", catchup: "Catch-up for 18 Nov is ready, due 9 Dec." },
    payments: { amount: "$480.00", due: "Due Tue 9 Dec", what: "2 unpaid invoices · 2 children", href: "/dashboard/parent/payments/inv1", action: "Pay now" },
    ...over,
  };
}

describe("ParentDashboardView", () => {
  it("one h1 naming the child; child pills only with two or more children", () => {
    const html = renderToStaticMarkup(h(ParentDashboardView, { v: view() }));
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(text(html)).toContain("How Aarav is going");
    expect(html).toMatch(/aria-pressed="true"[^>]*>[\s\S]*?Aarav Patel/);
    const one = renderToStaticMarkup(h(ParentDashboardView, { v: view({ kids: [view().kids[0]] }) }));
    expect(one).not.toContain("Choose a child");
  });

  it("subject cards: Year level, age-expected, tag in words, lessons meter, next step", () => {
    const t = text(renderToStaticMarkup(h(ParentDashboardView, { v: view() })));
    expect(t).toContain("Numeracy On track Year 5 Age-expected: Year 5");
    expect(t).toContain("Reading Extra support Year 4");
    expect(t).toContain("2 lessons to the next level test");
    const html = renderToStaticMarkup(h(ParentDashboardView, { v: view() }));
    expect(html).toContain('aria-valuetext="4 of 6 lessons"'); // R2-1: out of the lessons the level has
  });

  it("the level line has a data table with Year labels, never an assessment age", () => {
    const html = renderToStaticMarkup(h(ParentDashboardView, { v: view() }));
    expect(html).toContain("Numeracy level compared with age-expected");
    expect(html).toMatch(/<th scope="row">Term 2<\/th><td>Yr 4<\/td><td>Yr 5<\/td>/);
    expect(text(html)).not.toMatch(/\b\d{1,2}\.\d{1,2}\b/);
  });

  it("recent sessions: shared note in Atkinson with the tutor; no note → who it was with", () => {
    const html = renderToStaticMarkup(h(ParentDashboardView, { v: view() }));
    expect(html).toMatch(/class="font-read[^"]*">Aarav got 4 in a row on his own\.</);
    expect(text(html)).toContain("Priya Sharma, tutor");
    expect(text(html)).toContain("With Marcus Lee");
  });

  it("WF-12: a recent session says whether the child was there once the register is taken, and nothing before", () => {
    const v = view();
    const withWord = { ...v, sessions: v.sessions.map((s, i) => ({ ...s, attendance: i === 0 ? "Attended" : null })) };
    const html = renderToStaticMarkup(h(ParentDashboardView, { v: withWord }));
    expect(text(html).match(/· Attended/g)).toHaveLength(1);
    expect(text(renderToStaticMarkup(h(ParentDashboardView, { v })))).not.toContain("Not marked");
  });

  it("next session, this term with catch-up, and a link to what is owing (there is no online payment yet)", () => {
    const html = renderToStaticMarkup(h(ParentDashboardView, { v: view() }));
    const t = text(html);
    expect(t).toContain("Next session Mon 7 Dec · 4:00 PM");
    expect(t).toContain("sessions attended 11 / 12");
    expect(t).toContain("Catch-up for 18 Nov is ready, due 9 Dec.");
    expect(t).toContain("$480.00");
    expect(html).toMatch(/href="\/dashboard\/parent\/payments\/inv1"[^>]*>Pay now</);
    expect(html).toContain('href="/dashboard/parent/assessment"');
  });

  it("never shows XP or ranks; no Switch to online (attendance mode is per session, not per child)", () => {
    const t = text(renderToStaticMarkup(h(ParentDashboardView, { v: view() })));
    expect(t).not.toMatch(/\bXP\b|rank|leaderboard/i);
    expect(t).not.toContain("Switch to online");
  });

  it("next session: Absent or late? opens a dialog; once reported it says so in words instead", () => {
    const html = renderToStaticMarkup(h(ParentDashboardView, { v: view() }));
    expect(html).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*>Absent or late\?<\/button>/);
    const done = text(renderToStaticMarkup(h(ParentDashboardView, { v: view({ next: { ...view().next!, reported: true } }) })));
    expect(done).toContain("Absence reported");
    expect(done).not.toContain("Absent or late?");
    const live = text(renderToStaticMarkup(h(ParentDashboardView, { v: view({ next: { ...view().next!, canReport: false } }) })));
    expect(live).not.toContain("Absent or late?");
    // WF-14: while the child's session is LIVE the card says so
    expect(text(renderToStaticMarkup(h(ParentDashboardView, { v: view({ next: { ...view().next!, canReport: false, live: true } }) })))).toContain("In session now");
    expect(text(renderToStaticMarkup(h(ParentDashboardView, { v: view() })))).not.toContain("In session now");
  });

  it("tutor recognition: reason, the note as an Atkinson quote, who and when, stars this term; hidden with none", () => {
    const html = renderToStaticMarkup(h(ParentDashboardView, { v: view() }));
    const t = text(html);
    expect(t).toContain("Tutor recognition");
    expect(t).toContain("Great strategy");
    expect(html).toMatch(/<blockquote class="font-read[^"]*">[\s\S]*Drew it out first and caught his own mistake\.[\s\S]*<\/blockquote>/);
    expect(t).toContain("Priya Sharma · Tuesday");
    expect(t).toContain("3 stars this term");
    const none = text(renderToStaticMarkup(h(ParentDashboardView, { v: view({ recognition: null }) })));
    expect(none).not.toContain("Tutor recognition");
    const noNote = renderToStaticMarkup(h(ParentDashboardView, { v: view({ recognition: { ...view().recognition!, note: null, term: null } }) }));
    expect(noNote).not.toContain("<blockquote");
    expect(text(noNote)).not.toContain("stars this term");
  });

  it("recent sessions link to the Sessions page", () => {
    const html = renderToStaticMarkup(h(ParentDashboardView, { v: view() }));
    expect(html).toMatch(/href="\/dashboard\/parent\/sessions"[^>]*>All sessions</);
  });

  it("WF-12: with no payment instructions the button reads View invoice, never Pay", () => {
    const t = text(renderToStaticMarkup(h(ParentDashboardView, { v: view({ payments: { ...view().payments!, action: "View invoice" } }) })));
    expect(t).toContain("View invoice");
    expect(t).not.toMatch(/Pay now/);
  });

  it("WF-12: empty figures say what they mean", () => {
    const t = text(renderToStaticMarkup(h(ParentDashboardView, { v: view({ term: { attended: "No sessions marked this term", homework: "No homework set this term", catchup: null } }) })));
    expect(t).toContain("No homework set this term");
    expect(t).not.toMatch(/homework done/);
  });

  it("WF-12: a subject card carries its latest level change", () => {
    const s = { ...view().subjects[0], change: "Moved back from Year 6" };
    const t = text(renderToStaticMarkup(h(ParentDashboardView, { v: view({ subjects: [s] }) })));
    expect(t).toContain("Year 5");
    expect(t).toContain("Moved back from Year 6");
  });

  it("empty states", () => {
    const t = text(
      renderToStaticMarkup(h(ParentDashboardView, { v: view({ subjects: [], chart: null, sessions: [], next: null, recognition: null, payments: null, term: { attended: "—", homework: "—", catchup: null } }) })),
    );
    expect(t).toContain("hasn't been placed at a level yet");
    expect(t).toContain("No sessions booked yet.");
    expect(t).toContain("Nothing to pay right now.");
  });
});

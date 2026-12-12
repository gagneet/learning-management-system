// @featuretrace:student-home — The three student homes render the designed sections from a view, with no XP, ranks or streaks.
// Layer: test
// Related: components/student-home/YoungHome.tsx
//          components/student-home/MiddleHome.tsx
//          components/student-home/TeenHome.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import YoungHome from "@/components/student-home/YoungHome";
import MiddleHome from "@/components/student-home/MiddleHome";
import TeenHome from "@/components/student-home/TeenHome";
import type { StudentHomeView } from "@/lib/student-home-data";

const text = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
/** The opening <a> tag whose href is `href` (attribute order independent). */
const anchor = (html: string, href: string) => html.match(new RegExp(`<a[^>]*href="${href.replace(/[?.]/g, "\\$&")}"[^>]*>`))?.[0] ?? "";

function view(over: Partial<StudentHomeView> = {}): StudentHomeView {
  return {
    tier: "tier2",
    firstName: "Aarav",
    fullName: "Aarav Shah",
    centreName: "Parramatta Centre",
    todayLabel: "Wednesday, 2 December",
    rewards: true,
    today: {
      sessionId: "s1",
      title: "Maths & Reading",
      tutorName: "Ms Priya",
      timeText: "4:00 pm",
      placeText: "Room 2",
      status: "SCHEDULED",
      steps: [
        { id: "a", title: "Listen and read", kind: "COMPUTER", minutes: 5, state: "done" },
        { id: "b", title: "Sound game", kind: "COMPUTER", minutes: 15, state: "now" },
        { id: "c", title: "Draw and write", kind: "WRITTEN", minutes: 15, state: "todo" },
      ],
      doneCount: 1,
      continueHref: "/dashboard/student/exercises/ex2?enrollment=e1",
      continueTitle: "Sound game",
    },
    homework: [
      { id: "h1", title: "Fractions practice set", subtitle: "Maths · 3 exercises", open: true, pct: 67, progressText: "2 of 3 done", dueText: "Due Friday", tone: "normal", href: "/dashboard/student/exercises/x?homework=h1" },
      { id: "h2", title: "Spelling list", subtitle: "English · 1 exercise", open: false, pct: 100, progressText: "9 / 10", dueText: "Feedback ready", tone: "done", href: "/dashboard/student/exercises/y?homework=h2" },
    ],
    dueThisWeek: { count: 1, soonest: "Due tomorrow: Essay plan" },
    levels: [
      { placementId: "p1", subject: "MATHEMATICS", subjectName: "Maths", yearLabel: "Year 5", done: 3, total: 25, promotionNext: false, nextText: "22 lessons, then the Level Test", vs: { text: "+0.4 yrs", tone: "ahead" } },
      { placementId: "p2", subject: "READING", subjectName: "Reading", yearLabel: "Year 4", done: 10, total: 25, promotionNext: false, nextText: "15 lessons, then the Level Test", vs: { text: "at level", tone: "at" } },
    ],
    levelChart: { subjectName: "Maths", xLabels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], level: [null, 4.5, 4.5, 5, 5, 5], expected: [5.1, 5.2, 5.3, 5.4, 5.5, 5.6] },
    tutorNote: { text: "You kept trying on the hard words!", tutorName: "Ms Priya", when: "today" },
    groupGoal: null,
    weeklyRun: { weeks: [{ label: "W1", state: "on" }, { label: "Fixed", state: "fixed" }, { label: "W3", state: "off" }, { label: "W4", state: "on" }, { label: "W5", state: "on" }, { label: "W6", state: "on" }], count: 5 },
    stars: 7,
    nextSession: { id: "s1", title: "Algebra · Quadratics", mode: "ONLINE", whenText: "6:00 pm", tutorName: "Marcus Lee", live: false, joinHref: "https://meet.example/x", external: true },
    upcomingAssessment: { title: "Maths Level Test", detail: "Year 5 → next level · ask your tutor for the date" },
    goals: [{ id: "g1", text: "Reach Year 6 in Maths", achieved: false, targetText: "By 2 Mar 2027" }],
    ...over,
  };
}

const NO_REWARD_NOISE = /\bXP\b|Leaderboard|Streak|Total XP|Badges Earned/i;

describe("Our group goal (Phase 6)", () => {
  const goal = { title: "Master 12 lessons together this week", className: "Year 5 Maths", target: 12, done: 8, pct: 67, reached: false, mine: 2, daysLeft: 3 };
  it("shows the shared number, what you added and the days left, as a meter; no names or ranks", () => {
    const html = renderToStaticMarkup(h(MiddleHome, { view: view({ groupGoal: goal }) }));
    expect(html).toContain("Our group goal");
    expect(html).toContain('role="meter"');
    expect(text(html)).toContain("8 of 12 · you added 2");
    expect(text(html)).toContain("3 days left");
  });
  it("hidden when the class has no goal this week", () => {
    expect(renderToStaticMarkup(h(MiddleHome, { view: view({ groupGoal: null }) }))).not.toContain("Our group goal");
  });
});

describe("MiddleHome (9–13)", () => {
  const html = renderToStaticMarkup(h(MiddleHome, { view: view() }));
  it("greets by first name in the one h1 and shows today's session line", () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(text(html)).toContain("Hey Aarav, ready for today?");
    expect(text(html)).toContain("Maths & Reading with Ms Priya · 4:00 pm · Room 2");
  });
  it("today's plan: steps with the current one marked, a 60 px Continue (data-primary) to the current step", () => {
    expect(text(html)).toContain("1 of 3 done");
    expect(html).toContain('aria-current="step"');
    const a = anchor(html, "/dashboard/student/exercises/ex2?enrollment=e1");
    expect(a).toContain('data-primary="true"');
    expect(a).toContain("h-[60px]");
    expect(text(html)).toContain("Continue: Sound game");
  });
  it("homework rows and a See all homework link", () => {
    expect(html).toMatch(/href="\/dashboard\/student\/homework"[^>]*>See all<span class="sr-only"> homework<\/span>/);
    expect(text(html)).toContain("2 of 3 done");
    expect(text(html)).toContain("Feedback ready");
  });
  it("teal level card in Year levels with a lessons meter, linked to the levels page", () => {
    expect(text(html)).toContain("Maths · Year 5");
    expect(html).toMatch(/role="meter"[^>]*aria-valuenow="3"/);
    expect(html).toContain('href="/dashboard/student/assessment"');
  });
  it("tutor note and weekly run (repaired week says Fixed); no group goal without data", () => {
    expect(text(html)).toContain("From your tutor");
    expect(text(html)).toContain("Fixed");
    expect(text(html)).toContain("repaired with a catch-up");
    expect(text(html)).not.toContain("group goal");
  });
  it("review 3 (M-4): one grid column below 1024 px, and the Continue label can shrink, so the page fits 390 px", () => {
    expect(html).toMatch(/<div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-/);
    expect(html).toMatch(/<span class="min-w-0 truncate">Continue: Sound game<\/span>/);
  });
  it("no XP, leaderboard or streak", () => {
    expect(text(html)).not.toMatch(NO_REWARD_NOISE);
  });
  it("no session today: says so and links to sessions; no weekly run without attendance", () => {
    const empty = text(renderToStaticMarkup(h(MiddleHome, { view: view({ today: null, weeklyRun: null, tutorNote: null }) })));
    expect(empty).toContain("There's no lesson today.");
    expect(empty).toContain("See my sessions");
    expect(empty).not.toContain("Weekly run");
    expect(empty).not.toContain("From your tutor");
  });
});

describe("YoungHome (5–8)", () => {
  const v = view({ tier: "tier1", firstName: "Mia" });
  const html = renderToStaticMarkup(h(YoungHome, { view: v }));
  it("Hi {name}! at 48 px bold in the one h1", () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toMatch(/<h1[^>]*sm:text-\[48px\][^>]*>Hi Mia!<\/h1>/);
  });
  it("three step cards: done / now (orange border, offset shadow, Start with data-primary) / on paper", () => {
    const t = text(html);
    expect(t).toContain("Done!");
    expect(t).toContain("On paper");
    const a = anchor(html, "/dashboard/student/exercises/ex2?enrollment=e1");
    expect(a).toContain('data-primary="true"');
    expect(a).toContain("border-4 border-owl");
    expect(a).toContain("shadow-[0_8px_0_#F2C08C]");
    expect(html).toMatch(/h-20[^>]*>.*Start<\/span>/);
  });
  it("review 3 (M-7): the three step cards share a row only from 1024 px, so on a tablet each card is full width", () => {
    expect(html).toContain('<section aria-label="Today" class="grid gap-6 lg:grid-cols-3">');
  });
  it("reading path as stepping stones; My stars links to awards with the count and the latest praise", () => {
    expect(text(html)).toContain("My reading path");
    expect(html).toMatch(/<div role="meter"[^>]*><ol aria-hidden="true"/); // AUD-wcag-7: meter on a wrapper (wcag Low 2)
    expect(html).toMatch(/href="\/dashboard\/student\/gamification"/);
    expect(html).toMatch(/data-testid="star-count">7</);
    expect(text(html)).toContain("From Ms Priya, today");
  });
  it("no numbers on screen except the star count", () => {
    const visible = text(html.replace(/<div role="meter"[^>]*><ol aria-hidden="true"[\s\S]*?<\/ol><\/div>/, "").replace(/<span class="sr-only">[^<]*<\/span>/g, ""));
    expect(visible.replace(/\b7\b/, "").match(/\d/g)).toBeNull();
  });
  it("rewards off: no stars and no awards link, the praise stays", () => {
    const off = renderToStaticMarkup(h(YoungHome, { view: { ...v, rewards: false } }));
    expect(off).not.toContain("/dashboard/student/gamification");
    expect(text(off)).not.toContain("My stars");
    expect(text(off)).toContain("From your tutor");
  });
});

describe("TeenHome (14+)", () => {
  const html = renderToStaticMarkup(h(TeenHome, { view: view({ tier: "tier3", fullName: "Hannah Lee", firstName: "Hannah" }) }));
  const t = text(html);
  it("date as the one h1, name and centre under it", () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toMatch(/<h1[^>]*>Wednesday, 2 December<\/h1>/);
    expect(t).toContain("Hannah Lee · Parramatta Centre");
  });
  it("three summary cards: next session with Join, due this week, upcoming assessment", () => {
    expect(t).toContain("Next session");
    expect(html).toMatch(/href="https:\/\/meet\.example\/x" target="_blank" rel="noopener noreferrer"[^>]*>Join/);
    expect(t).toContain("1 item");
    expect(t).toContain("Due tomorrow: Essay plan");
    expect(t).toContain("Maths Level Test");
  });
  it("subjects table with level progress, Year level and vs-year delta", () => {
    expect(html).toMatch(/<table[^>]*>[\s\S]*<th scope="row"[^>]*>Maths<\/th>/);
    expect(t).toContain("+0.4 yrs");
    expect(t).toContain("at level");
    expect(t).toContain("Year 5");
  });
  it("line chart of the assessed level against the dashed expected line (with a data table)", () => {
    expect(t).toContain("Maths assessed level, this year");
    expect(html).toContain('stroke-dasharray="5 4"');
    expect(t).toContain("Expected for my age");
  });
  it("homework checklist (open work only), goals with Edit, private feedback with a lock", () => {
    expect(t).toContain("Fractions practice set");
    expect(t).not.toContain("Spelling list");
    expect(html).toMatch(/href="\/dashboard\/student\/goals"[^>]*>Edit/);
    expect(t).toContain("Private feedback");
    expect(html).toMatch(/lucide-lock/);
  });
  it("review 3 (M-5): one grid column below 1024 px, so the subjects table scrolls inside its card on a phone", () => {
    expect(html).toMatch(/<div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-/);
  });
  it("no XP, leaderboard or streak", () => {
    expect(t).not.toMatch(NO_REWARD_NOISE);
  });
  it("no chart without history; empty cards say so", () => {
    const e = text(renderToStaticMarkup(h(TeenHome, { view: view({ tier: "tier3", levelChart: null, nextSession: null, upcomingAssessment: null, tutorNote: null }) })));
    expect(e).not.toContain("assessed level, this year");
    expect(e).toContain("No sessions booked.");
    expect(e).toContain("Nothing booked.");
    expect(e).not.toContain("Private feedback");
  });
});

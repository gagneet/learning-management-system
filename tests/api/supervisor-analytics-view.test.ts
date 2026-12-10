// @featuretrace:supervisor-analytics — The centre overview view: period links, KPI strip, money only when given (D5), tables.
// Layer: test
// Related: app/dashboard/supervisor/SupervisorAnalyticsView.tsx
//          lib/supervisor-analytics.ts
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SupervisorAnalyticsView, type SupervisorView } from "@/app/dashboard/supervisor/SupervisorAnalyticsView";
import { markingBacklog } from "@/lib/supervisor-analytics";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const text = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const NOW = new Date("2026-12-02T00:00:00Z");

function view(over: Partial<SupervisorView> = {}): SupervisorView {
  return {
    base: "/dashboard/supervisor",
    eyebrow: "Main Campus · Term 4",
    period: "term",
    financeFirst: false,
    kpis: [
      { label: "Active students", value: "8", delta: { text: "+2 vs Term 3", tone: "up" }, href: "/admin/users?role=STUDENT" },
      { label: "Attendance", value: "92%", delta: { text: "−1.5 pts vs Term 3", tone: "warn" } },
      { label: "Avg group size", value: "5.4", delta: { text: "3 sessions above 6", tone: "warn" }, icon: "users" },
      { label: "Lessons mastered", value: "9", delta: null },
      { label: "Tutors", value: "2", delta: null, href: "/admin/users?role=TEACHER" },
      { label: "Unpaid invoices", value: "5", delta: null },
    ],
    pendingRefunds: 0,
    progress: { rows: [{ label: "Year 3–4", values: { behind2: 1, behind1: 1, within: 2, ahead: 0 }, n: 4 }], counted: 4 },
    revenue: null,
    tutors: [
      { id: "t1", name: "Priya Sharma", avg: 6.8, sessions: 18, hours: 24, toMark: 12 },
      { id: "t2", name: "Tom Lee", avg: null, sessions: 0, hours: 0, toMark: 0 },
    ],
    tutorsHref: "/admin/users?role=TEACHER",
    backlog: markingBacklog([{ submittedAt: new Date(NOW.getTime() - 60 * 3_600_000), tutorId: "t1" }], NOW),
    risk: {
      total: 7,
      href: "/dashboard/supervisor/assessment-risk",
      rows: [
        { studentId: "s1", name: "Isla Brown", reasons: ["Missed 3 sessions", "2.1 yrs behind in numeracy"], tutor: "Priya Sharma", severity: "high", year: "Year 4", weeks: [true, false, true], href: "/dashboard/tutor/students/s1/assessment" },
      ],
    },
    unplaced: { students: [], canPlace: true },
    ...over,
  };
}

describe("SupervisorAnalyticsView", () => {
  it("one h1, the eyebrow, and URL-driven Week / Term / Year links with the current one marked", () => {
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view() }));
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(text(html)).toContain("Main Campus · Term 4");
    expect(html).toContain('href="/dashboard/supervisor?period=week"');
    expect(html).toContain('href="/dashboard/supervisor?period=year"');
    expect(html).toMatch(/<a aria-current="true"[^>]*href="\/dashboard\/supervisor\?period=term"/);
  });

  it("KPI strip: six tiles, linked ones named by their label, deltas in words", () => {
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view() }));
    expect(html.match(/<article/g)).toHaveLength(6);
    expect(html).toMatch(/<a [^>]*href="\/admin\/users\?role=STUDENT"[^>]*>Active students<\/a>/);
    expect(html).toMatch(/<a [^>]*href="\/admin\/users\?role=TEACHER"[^>]*>Tutors<\/a>/);
    expect(text(html)).toContain("−1.5 pts vs Term 3");
    expect(text(html)).toContain("Unpaid invoices");
  });

  it("OPS-8: the pending-refunds banner opens Transactions filtered to pending, not Approvals", () => {
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view({ pendingRefunds: 2 }) }));
    expect(text(html)).toContain("2 refund requests waiting for a decision.");
    expect(html).toContain('href="/dashboard/supervisor/transactions?status=PENDING"');
    expect(html).not.toContain("/dashboard/supervisor/governance/approvals");
    expect(text(renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view() })))).not.toContain("refund request");
  });

  it("unplaced students: the card shows the first 10 and says how many there are", () => {
    const students = Array.from({ length: 13 }, (_, i) => ({ id: `s${i}`, name: `Student ${String(i).padStart(2, "0")}`, email: `s${i}@x` }));
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view({ unplaced: { students, canPlace: false } }) }));
    expect(text(html)).toContain("10 of 13 shown");
    expect(text(html)).toContain("Student 09");
    expect(text(html)).not.toContain("Student 10");
  });

  it("Export report downloads the CSV for the selected period", () => {
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view({ period: "week" }) }));
    expect(html).toMatch(/<a href="\/api\/v1\/supervisor-overview\/export\?period=week" download=""[^>]*>.*Export report<\/a>/);
  });

  it("D5: no revenue chart and no dollar figures without revenue data", () => {
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view() }));
    expect(text(html)).not.toMatch(/\$\d/);
    expect(text(html)).not.toContain("Revenue & outstanding fees");
    expect(text(html)).not.toMatch(/(^| )Outstanding/);
  });

  it("money roles: revenue chart with an overdue-invoices link; finance sees it before progress", () => {
    const revenue = { buckets: [{ label: "Nov", collected: 950, outstanding: 200 }, { label: "Dec", collected: 0, outstanding: 650 }], overdueInvoices: 2 };
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view({ revenue, financeFirst: true }) }));
    expect(text(html)).toContain("Revenue & outstanding fees");
    expect(html).toContain('href="/dashboard/supervisor/fees?status=OVERDUE"');
    expect(text(html)).toContain("2 overdue invoices");
    expect(html.indexOf("Revenue &amp; outstanding fees")).toBeLessThan(html.indexOf("Student progress vs. level"));
    const sup = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view({ revenue }) }));
    expect(sup.indexOf("Student progress vs. level")).toBeLessThan(sup.indexOf("Revenue &amp; outstanding fees"));
  });

  it("progress chart: no white labels inside bars; the student count per year group", () => {
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view() }));
    expect(text(html)).toContain("by year group · 4 students");
    expect(html).not.toMatch(/text-\[10px\] text-white"[^>]*>\d+%</);
    expect(html).toContain("Behind 2+ yrs");
  });

  it("tutor table: group size, over-6 noted for screen readers, to-mark amber at 10+", () => {
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view() }));
    expect(text(html)).toContain("6.8 (above 6)");
    expect(html).toMatch(/text-\[#B45309\][^>]*>12</);
    expect(text(html)).toContain("No sessions");
    expect(html).toMatch(/href="\/admin\/users\?role=TEACHER"[^>]*>All tutors</);
  });

  it("backlog: four age buckets and the past-SLA line", () => {
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view() }));
    for (const l of ["&lt; 24 h", "24–48 h", "2–5 days", "&gt; 5 days"]) expect(html).toContain(l);
    expect(text(html)).toContain("1 item past SLA.");
  });

  it("at-risk: severity in words, reasons, attendance strip, follow-up link; hidden when risk is null", () => {
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view() }));
    expect(text(html)).toContain("Isla Brown (High risk)");
    expect(text(html)).toContain("7 flagged · showing highest risk");
    expect(html).toContain('aria-label="Attended 2 of 3 weeks"');
    expect(html).toContain('aria-label="Plan follow-up for Isla Brown"');
    expect(html).toContain('href="/dashboard/supervisor/assessment-risk"');
    const fin = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view({ risk: null }) }));
    expect(fin).not.toContain("At-risk students");
  });

  it("R2-2: the revenue chart says which months it covers for each period", () => {
    const revenue = { buckets: [{ label: "Nov", collected: 950, outstanding: 200 }], overdueInvoices: 0 };
    const of = (period: SupervisorView["period"]) => text(renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view({ revenue, period }) })));
    expect(of("term")).toContain("AUD · last 6 months");
    expect(of("week")).toContain("AUD · last 6 weeks");
    expect(of("year")).toContain("AUD · last 12 months");
  });

  it("R2-2: the tutor's group size sits after the bar, never under the ideal marker; the card takes a full row below xl", () => {
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view() }));
    expect(html).not.toMatch(/absolute[^>]*>6\.8/);
    expect(html).toMatch(/flex-1[^>]*>(<span[^>]*><\/span>)+<\/div><span[^>]*>6\.8/);
    expect(html).toContain("xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]");
  });

  it("R2-2: at-risk shows two reasons and \"+N more\"; the full list stays for screen readers", () => {
    const reasons = ["Missed 3 sessions", "2.1 yrs behind in numeracy", "No homework in 3 weeks", "Low first-try accuracy"];
    const risk = { ...view().risk!, rows: [{ ...view().risk!.rows[0], reasons }] };
    const t = text(renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view({ risk }) })));
    expect(t).toContain("+2 more");
    expect(t).toContain("Low first-try accuracy");
    const one = text(renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view() })));
    expect(one).not.toContain("more");
  });

  it("R2-2: a year group under 3 students is greyed out", () => {
    const progress = { rows: [{ label: "Year 9–10", values: { behind2: 0, behind1: 0, within: 1, ahead: 0 }, n: 1 }, ...view().progress.rows], counted: 5 };
    const html = renderToStaticMarkup(h(SupervisorAnalyticsView, { v: view({ progress }) }));
    expect(html.match(/opacity-40/g)).toHaveLength(1);
  });

  it("unplaced students keep their placement links", () => {
    const html = renderToStaticMarkup(
      h(SupervisorAnalyticsView, { v: view({ unplaced: { students: [{ id: "u1", name: "Sam", email: "sam@x" }], canPlace: true } }) }),
    );
    expect(html).toContain('href="/dashboard/tutor/students/u1/assessment"');
  });
});

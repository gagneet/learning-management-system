// @featuretrace:supervisor-export — "Export report" on the centre overview: a CSV of what the screen shows, under the same rules.
// Layer: test
// Data flow: GET export (mocked Prisma/auth) → loadSupervisorOverview → overviewCsv → CSV sections, D5 money rule, formula guard (centre-scoped)
// Related: lib/supervisor/export.ts, app/api/v1/supervisor-overview/export/route.ts, lib/supervisor/overview.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { csvCell, overviewCsv } from "@/lib/supervisor/export";
import type { SupervisorView } from "@/app/dashboard/supervisor/SupervisorAnalyticsView";
import { auth as authFn } from "@/lib/auth";
import { loadSupervisorOverview as loadFn } from "@/lib/supervisor/overview";
import { GET } from "@/app/api/v1/supervisor-overview/export/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/supervisor/overview", () => ({
  OVERVIEW_ROLES: ["CENTER_SUPERVISOR", "CENTER_ADMIN", "FINANCE_ADMIN", "SUPER_ADMIN"],
  loadSupervisorOverview: vi.fn(),
}));

const view = (over: Partial<SupervisorView> = {}): SupervisorView => ({
  base: "/dashboard/supervisor",
  eyebrow: "Main Campus · Term 4",
  period: "term",
  financeFirst: false,
  kpis: [
    { label: "Active students", value: "12", delta: { text: "+12 vs Term 3", tone: "up" } },
    { label: "Attendance", value: "63%", delta: null },
  ],
  pendingRefunds: 0,
  progress: { rows: [{ label: "Years 3–4", values: { behind2: 1, behind1: 2, within: 3, ahead: 0 }, n: 6 }], counted: 6 },
  revenue: null,
  tutors: [{ id: "t", name: "Priya Sharma", avg: 4, sessions: 5, hours: 6.5, toMark: 2 }],
  tutorsHref: null,
  backlog: { buckets: [{ label: "< 24 h", count: 3, color: "#000" }], total: 3, pastSla: 1, pastSlaOneTutor: 0 },
  risk: { rows: [], all: [{ studentId: "s", name: "Michael Lee", reasons: ["Attendance below 70%", "Stalled 4 weeks"], tutor: "Priya Sharma", severity: "high", year: "Year 6", weeks: [], href: null }], total: 1, href: "/x" },
  unplaced: { students: [{ id: "u", name: "Ava Robinson", email: "student.teen@lms.com" }], canPlace: true },
  ...over,
});

describe("csvCell", () => {
  it("quotes, doubles quotes, and keeps numbers as numbers", () => {
    expect(csvCell('He said "hi"')).toBe('"He said ""hi"""');
    expect(csvCell(6.5)).toBe("6.5");
    expect(csvCell(null)).toBe('""');
  });
  it("negative: neutralises spreadsheet formulas in text", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell("@SUM(A1)")).toBe('"\'@SUM(A1)"');
    expect(csvCell("+12 vs Term 3")).toBe('"\'+12 vs Term 3"');
    // A leading line break is guarded too; it stays inside the quotes, so the row never splits.
    expect(csvCell("\n=1+1")).toBe('"\'\n=1+1"');
  });
});

describe("overviewCsv", () => {
  const at = new Date("2026-12-02T10:00:00Z");
  it("has every section the screen has, and the full at-risk list", () => {
    const csv = overviewCsv(view(), at);
    for (const h of ["Centre overview", "Key figures", "Progress vs expected level", "Tutor utilisation", "Marking backlog", "At-risk students", "Not yet placed"]) {
      expect(csv, h).toContain(h);
    }
    expect(csv).toContain('"Active students","12","\'+12 vs Term 3"');
    expect(csv).toContain('"Michael Lee","Year 6","Attendance below 70%; Stalled 4 weeks","Priya Sharma","high"');
    expect(csv).toContain('"Priya Sharma",4,5,6.5,2');
    expect(csv.split("\n")[0]).toBe('"Centre overview","Main Campus · Term 4"');
  });
  it("D5: no revenue section without revenue data; with it, collected and outstanding per month", () => {
    expect(overviewCsv(view(), at)).not.toContain("Revenue");
    const csv = overviewCsv(view({ revenue: { buckets: [{ label: "Nov", collected: 1600, outstanding: 950 }], overdueInvoices: 2 } }), at);
    expect(csv).toContain("Revenue & outstanding fees");
    expect(csv).toContain('"Nov",1600,950');
    expect(csv).toContain('"Overdue invoices",2');
  });
  it("lists every unplaced student, not just the ten the screen shows", () => {
    const students = Array.from({ length: 13 }, (_, i) => ({ id: `s${i}`, name: `Student ${i}`, email: `s${i}@x` }));
    const csv = overviewCsv(view({ unplaced: { students, canPlace: true } }), at);
    expect(csv).toContain('"Student 12","s12@x"');
  });
  it("finance: no at-risk or placement sections when the screen has none", () => {
    const csv = overviewCsv(view({ risk: null, unplaced: { students: [], canPlace: false } }), at);
    expect(csv).not.toContain("At-risk students");
    expect(csv).not.toContain("Not yet placed");
  });
});

describe("GET /api/v1/supervisor-overview/export", () => {
  const auth = authFn as unknown as Mock;
  const load = loadFn as unknown as Mock;
  const get = (q = "") => GET(new NextRequest(`http://x/api/v1/supervisor-overview/export${q}`));
  it("401 signed out; 403 for tutors, parents, students and assessors", async () => {
    auth.mockResolvedValueOnce(null);
    expect((await get()).status).toBe(401);
    for (const role of ["TEACHER", "PARENT", "STUDENT", "ASSESSOR"]) {
      auth.mockResolvedValueOnce({ user: { id: "u", role, centerId: "c1" } });
      expect((await get()).status, role).toBe(403);
    }
    expect(load).not.toHaveBeenCalled();
  });
  it("a supervisor gets a CSV download for the requested period, loaded with their own session", async () => {
    const session = { user: { id: "u", role: "CENTER_SUPERVISOR", centerId: "c1" } };
    auth.mockResolvedValueOnce(session);
    load.mockResolvedValueOnce(view());
    const res = await get("?period=week");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toMatch(/attachment; filename="centre-overview-week-\d{4}-\d{2}-\d{2}\.csv"/);
    expect(load).toHaveBeenLastCalledWith(session, "week");
    expect(await res.text()).toContain("Key figures");
  });
  it("an unknown period falls back to the default, like the page", async () => {
    auth.mockResolvedValueOnce({ user: { id: "u", role: "CENTER_ADMIN", centerId: "c1" } });
    load.mockResolvedValueOnce(view());
    await get("?period=decade");
    expect(load).toHaveBeenLastCalledWith(expect.anything(), "term");
  });
});

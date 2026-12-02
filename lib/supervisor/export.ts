// @featuretrace:supervisor-export — "Export report": the centre overview as a CSV, section by section, as the screen shows it.
// Layer: service
// Data flow: SupervisorView (lib/supervisor/overview.ts) → overviewCsv → GET /api/v1/supervisor-overview/export (centre-scoped)
// Related: app/dashboard/supervisor/SupervisorAnalyticsView.tsx
// Tests: tests/api/supervisor-export.test.ts
import type { SupervisorView } from "@/app/dashboard/supervisor/SupervisorAnalyticsView";

/** One CSV cell. Text is quoted, and text a spreadsheet would run as a formula (=, +, -, @, tab, CR, LF) is prefixed with '. */
export function csvCell(v: string | number | null | undefined): string {
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : '""';
  const text = String(v ?? "").replace(/^([=+\-@\t\r\n])/, "'$1");
  return `"${text.replace(/"/g, '""')}"`;
}

const row = (...cells: (string | number | null | undefined)[]) => cells.map(csvCell).join(",");

const GAP_HEADERS = ["Behind 2+ years", "Behind 1–2 years", "Within a year", "Ahead"] as const;

export function overviewCsv(v: SupervisorView, generatedAt: Date): string {
  const out: string[] = [row("Centre overview", v.eyebrow), row("Generated", generatedAt.toISOString()), ""];

  out.push(row("Key figures"), row("Measure", "Value", "Change"));
  for (const k of v.kpis) out.push(row(k.label, k.value, k.delta?.text ?? ""));
  if (v.pendingRefunds > 0) out.push(row("Refund requests waiting", v.pendingRefunds));
  out.push("");

  if (v.revenue) {
    out.push(row("Revenue & outstanding fees"), row("Month", "Collected (AUD)", "Outstanding (AUD)"));
    for (const b of v.revenue.buckets) out.push(row(b.label, b.collected, b.outstanding));
    out.push(row("Overdue invoices", v.revenue.overdueInvoices), "");
  }

  out.push(row("Progress vs expected level"), row("Year group", ...GAP_HEADERS, "Students"));
  for (const r of v.progress.rows) out.push(row(r.label, r.values.behind2, r.values.behind1, r.values.within, r.values.ahead, r.n));
  out.push("");

  out.push(row("Tutor utilisation"), row("Tutor", "Avg students per session", "Sessions", "Hours", "To mark"));
  for (const t of v.tutors) out.push(row(t.name, t.avg, t.sessions, t.hours, t.toMark));
  out.push("");

  out.push(row("Marking backlog"), row("Waiting", "Items"));
  for (const b of v.backlog.buckets) out.push(row(b.label, b.count));
  out.push(row("Total", v.backlog.total), row("Past 48 h", v.backlog.pastSla), "");

  if (v.risk) {
    out.push(row("At-risk students"), row("Student", "Year", "Reasons", "Tutor", "Risk"));
    for (const r of v.risk.all) out.push(row(r.name, r.year, r.reasons.join("; "), r.tutor, r.severity));
    out.push("");
  }

  if (v.unplaced.students.length > 0) {
    out.push(row("Not yet placed"), row("Student", "Email"));
    for (const s of v.unplaced.students) out.push(row(s.name, s.email));
    out.push("");
  }
  return out.join("\n");
}

// @featuretrace:assessment-analytics — Assessment Analytics view (template G): KPI strip, progress vs level by year group, subject and
// tutor (100 % stacked bars), subject breakdown table, recent level changes. Pure view: no hooks, no data fetching.
// Layer: frontend
// Data flow: page.tsx → AnalyticsData → AnalyticsPage / KpiStrip / StackedBars / DataTable
// Related: app/dashboard/supervisor/assessment-analytics/page.tsx
//          components/templates/AnalyticsPage.tsx
// Tests: tests/api/assessment-analytics.test.ts
import { METRIC_HINT } from "@/lib/supervisor-analytics";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { AnalyticsPage, DataTable, TD, TH, type Kpi } from "@/components/templates";
import { StackedBars } from "@/components/charts/StackedBars";
import { GAP_BUCKETS } from "@/components/charts/scale";
import type { ProgressRow } from "@/lib/supervisor-analytics";

export interface AnalyticsData {
  kpis: { placements: number; students: number; ready: number; lessons: number; attempts: number; promoted: number; noDob: number };
  byYear: { rows: ProgressRow[]; counted: number };
  bySubject: ProgressRow[];
  byTutor: ProgressRow[];
  subjects: { subject: string; total: number; ready: number; below: number; avgLessons: number }[];
  history: { id: string; student: string; change: string; tone: "up" | "down" | "neutral"; from: string | null; to: string; subject: string; by: string; when: string }[];
}

const SERIES = GAP_BUCKETS.map((b) => ({ key: b.key, label: b.label, color: b.color }));
const LINK = "inline-flex min-h-11 items-center font-medium text-[var(--role-ink,#0E6E78)] underline-offset-4 hover:underline dark:text-blue-300";
const CARD = "rounded-card border border-line bg-white px-[22px] py-5 dark:border-gray-700 dark:bg-gray-800";
const TONE = {
  up: { Icon: ArrowUpRight, cls: "text-need-ok dark:text-green-300" },
  down: { Icon: ArrowDownRight, cls: "text-[#C2362B] dark:text-red-300" },
  neutral: { Icon: Minus, cls: "text-ink-3 dark:text-gray-400" },
} as const;

function Progress({ title, rows, note }: { title: string; rows: ProgressRow[]; note: string }) {
  return rows.length === 0 ? (
    <section className={CARD}>
      <h2 className="text-base font-semibold text-ink dark:text-white">{title}</h2>
      <p className="mt-2 text-sm text-ink-2 dark:text-gray-300">No placed students with a date of birth yet.</p>
    </section>
  ) : (
    <StackedBars title={title} note={note} series={SERIES} rows={rows.map((r) => ({ label: r.label, values: r.values, aside: String(r.n) }))} mode="percent" />
  );
}

export function AssessmentAnalyticsView({ d }: { d: AnalyticsData }) {
  const { kpis } = d;
  const rate = kpis.attempts > 0 ? Math.round((kpis.promoted / kpis.attempts) * 100) : null;
  const strip: Kpi[] = [
    { label: "Active placements", value: kpis.placements, delta: `${kpis.students} student${kpis.students === 1 ? "" : "s"}`, trend: "none" },
    { label: "Ready to promote", value: kpis.ready, delta: "Waiting for a level test", trend: "none" },
    { label: "Lessons mastered", hint: METRIC_HINT.lessonsMastered, value: new Intl.NumberFormat("en-AU").format(kpis.lessons), delta: "At current levels", trend: "none" },
    { label: "Promotion pass rate", value: rate === null ? "—" : `${rate}%`, delta: `${kpis.promoted} of ${kpis.attempts} tests, 30 days`, trend: "none" },
  ];

  return (
    <AnalyticsPage
      eyebrow="Assessment"
      title="Assessment Analytics"
      description="Progress against level by year group, subject and tutor, across the centre's active placements."
      kpis={strip}
      charts={
        <>
          <Progress title="Progress vs level by year group" note={`each student once · ${d.byYear.counted} counted`} rows={d.byYear.rows} />
          <Progress title="Progress vs level by subject" note="each placement" rows={d.bySubject} />
          <Progress title="Progress vs level by tutor" note="placements by the tutor who placed them" rows={d.byTutor} />
          <section className={`${CARD} flex flex-col gap-3`} aria-labelledby="breakdown-heading">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 id="breakdown-heading" className="text-base font-semibold text-ink dark:text-white">Subject breakdown</h2>
              <Link href="/dashboard/supervisor/assessment-risk" className={`${LINK} ml-auto text-[13px]`}>Students at risk</Link>
            </div>
            {d.subjects.length === 0 ? (
              <p className="text-sm text-ink-2 dark:text-gray-300">No placement data available yet.</p>
            ) : (
              <DataTable caption="Placements by subject" minWidth={480}>
                <thead>
                  <tr>
                    <th scope="col" className={TH}>Subject</th>
                    <th scope="col" className={`${TH} text-right`}>Placements</th>
                    <th scope="col" className={`${TH} text-right`}>Ready</th>
                    <th scope="col" className={`${TH} text-right`}>Behind 1+ yr</th>
                    <th scope="col" className={`${TH} text-right`}>Avg lessons</th>
                  </tr>
                </thead>
                <tbody>
                  {d.subjects.map((s) => (
                    <tr key={s.subject}>
                      <th scope="row" className={`${TD} text-left font-medium`}>{s.subject}</th>
                      <td className={`${TD} text-right tabular-nums`}>{s.total}</td>
                      <td className={`${TD} text-right tabular-nums`}>{s.ready}</td>
                      <td className={`${TD} text-right tabular-nums ${s.below > 0 ? "font-semibold text-[#C2362B] dark:text-red-300" : ""}`}>{s.below}</td>
                      <td className={`${TD} text-right tabular-nums`}>{s.avgLessons}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )}
            {kpis.noDob > 0 && (
              <p className="text-xs text-ink-3 dark:text-gray-400">
                {kpis.noDob} placement{kpis.noDob === 1 ? " has" : "s have"} no date of birth on file, so {kpis.noDob === 1 ? "it isn't" : "they aren't"} in the progress charts.
              </p>
            )}
          </section>
        </>
      }
    >
      <section className={CARD} aria-labelledby="activity-heading">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 id="activity-heading" className="text-base font-semibold text-ink dark:text-white">Recent assessment activity</h2>
          <span className="text-xs text-ink-3 dark:text-gray-400">last 30 days</span>
        </div>
        {d.history.length === 0 ? (
          <p className="mt-3 text-sm text-ink-2 dark:text-gray-300">No level changes recorded in the last 30 days.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line-soft dark:divide-gray-700">
            {d.history.map((h) => {
              const { Icon, cls } = TONE[h.tone];
              return (
                <li key={h.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2.5 text-[13px]">
                  <Icon className={`h-4 w-4 shrink-0 self-center ${cls}`} aria-hidden="true" />
                  <span className="font-medium text-ink dark:text-white">{h.student}</span>
                  <span className="text-ink-2 dark:text-gray-300">
                    {h.change} in {h.subject}
                    {h.from ? ` (${h.from} → ${h.to})` : ` at ${h.to}`}
                  </span>
                  <span className="ml-auto text-xs text-ink-2 dark:text-gray-300">{h.by}</span>
                  <span className="w-16 text-right font-mono text-xs text-ink-3 dark:text-gray-400">{h.when}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </AnalyticsPage>
  );
}

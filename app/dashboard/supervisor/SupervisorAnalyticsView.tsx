// @featuretrace:supervisor-analytics — Centre overview (design: Supervisor Analytics): period switch, 6 KPIs, progress vs level,
// revenue (money roles only, D5), tutor utilisation, marking backlog, at-risk students. Pure view: no hooks, no data fetching.
// Layer: frontend
// Data flow: page.tsx (Prisma → lib/supervisor-analytics) → SupervisorView props → this view
// Related: app/dashboard/supervisor/page.tsx
//          lib/supervisor-analytics.ts
//          components/charts/StackedBars.tsx
// Tests: tests/api/supervisor-analytics-view.test.ts
import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, Clock, Download, TrendingDown, TrendingUp, Users } from "lucide-react";
import { secondaryButton } from "@/components/templates/FormPage";
import { PageHeader } from "@/components/ui/PageHeader";
import { Segmented } from "@/components/ui/Segmented";
import { Banner } from "@/components/ui/Banner";
import { StackedBars } from "@/components/charts/StackedBars";
import { AttendanceStrip } from "@/components/charts/AttendanceStrip";
import { GAP_BUCKETS } from "@/components/charts/scale";
import { SERIES } from "@/lib/design/tokens";
import { EFFECTIVE_GROUP_SIZE } from "@/lib/tutoring/capacity";
import {
  PERIODS,
  compactAud,
  type Delta,
  type Period,
  type ProgressRow,
  type RiskRow,
  type TutorRow,
  type markingBacklog,
} from "@/lib/supervisor-analytics";

export interface Kpi {
  label: string;
  value: string;
  delta: Delta | null;
  /** Users icon (group size) or alert icon (overdue) instead of the trend arrow. */
  icon?: "users" | "alert";
  href?: string;
  /** R2-14: what the figure counts and for which period (tooltip + screen-reader text). */
  hint?: string;
}

export interface RiskView extends RiskRow {
  year: string | null;
  weeks: (boolean | "holiday")[];
  /** Placement / follow-up page; null when the role can't open it. */
  href: string | null;
}

export interface SupervisorView {
  base: string;
  eyebrow: string;
  period: Period;
  /** Finance sees revenue first. */
  financeFirst: boolean;
  kpis: Kpi[];
  pendingRefunds: number;
  progress: { rows: ProgressRow[]; counted: number };
  /** Null for roles that may not see money (D5). */
  revenue: { buckets: { label: string; collected: number; outstanding: number }[]; overdueInvoices: number } | null;
  tutors: TutorRow[];
  tutorsHref: string | null;
  backlog: ReturnType<typeof markingBacklog>;
  /** Null for roles without the academic risk pages (finance). */
  /** rows: the top five shown on screen; all: every at-risk student (the CSV export). */
  risk: { rows: RiskView[]; all: RiskView[]; total: number; href: string } | null;
  /** Every unplaced student: the card shows the first UNPLACED_SHOWN, the CSV export lists them all. */
  unplaced: { students: { id: string; name: string; email: string }[]; canPlace: boolean };
}

const UNPLACED_SHOWN = 10;
/** R2-2: a year group smaller than this is greyed out: one student is not a share. */
const SMALL_GROUP = 3;
const REASONS_SHOWN = 2;

/** CSV of this overview for the selected period (same data and money rules). */
export const EXPORT_HREF = "/api/v1/supervisor-overview/export";

const CARD = "rounded-card border border-line bg-white px-[22px] py-5 dark:border-gray-700 dark:bg-gray-800";
const H2 = "text-base font-semibold text-ink dark:text-white";
const NOTE = "text-xs text-ink-3 dark:text-gray-400";
const LINK = "font-medium text-[#A8531A] underline-offset-4 hover:text-[#7E3D12] hover:underline dark:text-orange-300 dark:hover:text-orange-200";
const TH = "pb-1.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.05em] text-ink-3 dark:text-gray-400";
// The Gray theme dims white cards to #ECEEF1; one shade darker keeps 4.5:1 there.
const TONE_CLASS: Record<Delta["tone"], string> = {
  up: "text-[#2E7D4F] dark:text-green-400 [.theme-gray_&]:text-[#1F5C39]",
  warn: "text-[#B45309] dark:text-amber-300 [.theme-gray_&]:text-[#92400E]",
  neutral: "text-ink-3 dark:text-gray-400",
};

function KpiTile({ k }: { k: Kpi }) {
  const Icon = k.icon === "users" ? Users : k.icon === "alert" ? AlertTriangle : k.delta?.tone === "warn" ? TrendingDown : TrendingUp;
  return (
    <article
      title={k.hint}
      className={`relative flex flex-col gap-1.5 rounded-[14px] border border-line bg-white px-[18px] py-4 dark:border-gray-700 dark:bg-gray-800 ${
        k.href ? "transition-colors duration-150 ease-out hover:border-line-hover has-[.card-link:focus-visible]:ring-[3px] has-[.card-link:focus-visible]:ring-[var(--role-ink)] dark:has-[.card-link:focus-visible]:ring-[var(--role-pill)] dark:hover:border-gray-500" : ""
      }`}
    >
      <p className="text-xs text-ink-2 dark:text-gray-300">
        {k.href ? (
          <Link href={k.href} className="card-link focus:outline-none after:absolute after:inset-0 after:rounded-[14px] after:content-['']">
            {k.label}
          </Link>
        ) : (
          k.label
        )}
        {k.hint && <span className="sr-only">: {k.hint}</span>}
      </p>
      <p className="text-[26px] font-semibold leading-tight tracking-[-0.01em] text-ink dark:text-white">{k.value}</p>
      {k.delta && (
        <p className={`flex items-center gap-1 text-xs ${TONE_CLASS[k.delta.tone]}`}>
          <Icon className="h-[13px] w-[13px] shrink-0" aria-hidden="true" />
          {k.delta.text}
        </p>
      )}
    </article>
  );
}

function CardHead({ title, note, action }: { title: string; note?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
      <h2 className={`${H2} flex-1`}>{title}</h2>
      {note && <span className={NOTE}>{note}</span>}
      {action && <span className="text-[13px]">{action}</span>}
    </div>
  );
}

function ProgressCard({ progress }: { progress: SupervisorView["progress"] }) {
  if (progress.rows.length === 0) {
    return (
      <section className={`${CARD} flex flex-col gap-3`}>
        <CardHead title="Student progress vs. level" />
        <p className="text-sm text-ink-2 dark:text-gray-300">No placed students with a date of birth yet. Levels show here once tutors place students.</p>
      </section>
    );
  }
  return (
    <StackedBars
      title="Student progress vs. level"
      note={`by year group · ${progress.counted} student${progress.counted === 1 ? "" : "s"}`}
      series={GAP_BUCKETS.map((b) => ({ key: b.key, label: b.label, color: b.color }))}
      rows={progress.rows.map((r) => ({ label: r.label, values: r.values, aside: String(r.n), dim: r.n < SMALL_GROUP }))}
      mode="percent"
      inlineLabels={false}
    />
  );
}

/** R2-2: the revenue chart's span (its buckets: revenueBuckets), which is not the KPI period. */
const REVENUE_SPAN: Record<Period, string> = { week: "last 6 weeks", term: "last 6 months", year: "last 12 months" };

function RevenueCard({ revenue, period }: { revenue: NonNullable<SupervisorView["revenue"]>; period: Period }) {
  return (
    <StackedBars
      title="Revenue & outstanding fees"
      note={`AUD · ${REVENUE_SPAN[period]}`}
      orientation="vertical"
      mode="absolute"
      height={196}
      format={compactAud}
      series={[
        { key: "collected", label: "Collected", color: "#C0601A" },
        { key: "outstanding", label: "Outstanding", color: SERIES.outstanding, hatch: SERIES.outstandingHatch },
      ]}
      rows={revenue.buckets.map((b) => ({ label: b.label, values: { collected: b.collected, outstanding: b.outstanding } }))}
      action={
        revenue.overdueInvoices > 0 ? (
          <Link href="/dashboard/supervisor/fees?status=OVERDUE" className={LINK}>
            {revenue.overdueInvoices} overdue invoice{revenue.overdueInvoices === 1 ? "" : "s"}
          </Link>
        ) : undefined
      }
    />
  );
}

function TutorCard({ tutors, href }: { tutors: TutorRow[]; href: string | null }) {
  const ideal = EFFECTIVE_GROUP_SIZE * 10; // % of the 0–10 scale
  return (
    <section className={`${CARD} flex flex-col gap-3`}>
      <CardHead
        title="Tutor utilisation"
        note={`avg students per session · line = ${EFFECTIVE_GROUP_SIZE}`}
        action={href ? <Link href={href} className={LINK}>All tutors</Link> : undefined}
      />
      {tutors.length === 0 ? (
        <p className="text-sm text-ink-2 dark:text-gray-300">No tutors in this centre yet.</p>
      ) : (
        <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
          <table className="w-full min-w-[520px] border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-line-soft dark:border-gray-700">
                <th scope="col" className={`${TH} w-[150px]`}>Tutor</th>
                <th scope="col" className={TH}>Group size</th>
                <th scope="col" className={`${TH} w-[70px] text-right`}>Sessions</th>
                <th scope="col" className={`${TH} w-[70px] text-right`}>Hours</th>
                <th scope="col" className={`${TH} w-[80px] text-right`}>To mark</th>
              </tr>
            </thead>
            <tbody>
              {tutors.map((t) => {
                const w = t.avg === null ? 0 : Math.min(100, t.avg * 10);
                return (
                  <tr key={t.id} className="border-b border-[#F6F3EE] last:border-0 dark:border-gray-700">
                    <th scope="row" className="py-[7px] pr-3 text-left font-medium text-ink dark:text-white">{t.name}</th>
                    <td className="py-[7px] pr-3">
                      {t.avg === null ? (
                        <span className="text-xs text-ink-3 dark:text-gray-400">No sessions</span>
                      ) : (
                        // R2-2: the value after the bar, so the ideal marker never strikes through it.
                        <div className="flex items-center gap-2">
                          <div className="relative h-3.5 flex-1 rounded bg-subtle dark:bg-gray-700">
                            <span
                              className="absolute inset-y-0 left-0 rounded"
                              style={{ width: `${w}%`, background: t.avg > EFFECTIVE_GROUP_SIZE ? SERIES.overCapacity : "#C0601A" }}
                              aria-hidden="true"
                            />
                            <span className="absolute -inset-y-[3px] w-0.5 bg-ink dark:bg-white" style={{ left: `${ideal}%` }} aria-hidden="true" />
                          </div>
                          <span className="w-8 shrink-0 text-right font-mono text-[11px] text-ink dark:text-white">
                            {t.avg.toFixed(1)}
                            {t.avg > EFFECTIVE_GROUP_SIZE && <span className="sr-only"> (above {EFFECTIVE_GROUP_SIZE})</span>}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="py-[7px] text-right font-mono text-xs text-ink dark:text-gray-100">{t.sessions}</td>
                    <td className="py-[7px] text-right font-mono text-xs text-ink dark:text-gray-100">{t.hours}</td>
                    <td className={`py-[7px] text-right font-mono text-xs ${t.toMark >= 10 ? TONE_CLASS.warn : "text-ink dark:text-gray-100"}`}>{t.toMark}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function BacklogCard({ backlog }: { backlog: SupervisorView["backlog"] }) {
  const top = Math.max(1, ...backlog.buckets.map((b) => b.count));
  return (
    <section className={`${CARD} flex flex-col gap-4`}>
      <CardHead title="Marking backlog" note={`${backlog.total} item${backlog.total === 1 ? "" : "s"} by age · SLA 48 h`} />
      <ul className="flex flex-col gap-3">
        {backlog.buckets.map((b) => (
          <li key={b.label} className="grid grid-cols-[90px_minmax(0,1fr)_30px] items-center gap-3 text-[13px]">
            <span className="text-ink-2 dark:text-gray-300">{b.label}</span>
            <span className="h-6 rounded-[5px]" style={{ width: `${(b.count / top) * 100}%`, background: b.color }} aria-hidden="true" />
            <span className="text-right font-mono text-xs text-ink dark:text-gray-100">{b.count}</span>
          </li>
        ))}
      </ul>
      {backlog.pastSla > 0 ? (
        <p role="status" className="mt-auto flex items-center gap-2.5 rounded-xl bg-[#FDF1E6] px-3.5 py-3 text-[13px] text-[#7E3D12] dark:bg-orange-950/40 dark:text-orange-100">
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          {backlog.pastSla} item{backlog.pastSla === 1 ? "" : "s"} past SLA
          {backlog.pastSlaOneTutor > 1 ? `, ${backlog.pastSlaOneTutor} with one tutor.` : "."}
        </p>
      ) : (
        <p className="mt-auto flex items-center gap-2.5 rounded-xl bg-subtle px-3.5 py-3 text-[13px] text-ink-2 dark:bg-gray-700 dark:text-gray-200">
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          Nothing is past the 48 h SLA.
        </p>
      )}
    </section>
  );
}

const SEVERITY = {
  high: { color: "#C2362B", word: "High risk" },
  medium: { color: "#C0601A", word: "At risk" },
} as const;

function RiskCard({ risk }: { risk: NonNullable<SupervisorView["risk"]> }) {
  return (
    <section className={`${CARD} flex flex-col gap-1`}>
      <div className="mb-2.5">
        <CardHead
          title="At-risk students"
          note={risk.total > risk.rows.length ? `${risk.total} flagged · showing highest risk` : `${risk.total} flagged`}
          action={<Link href={risk.href} className={LINK}>View all</Link>}
        />
      </div>
      {risk.rows.length === 0 ? (
        <p className="py-2 text-sm text-ink-2 dark:text-gray-300">No students are flagged right now.</p>
      ) : (
        <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
          <table className="w-full min-w-[760px] border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-line-soft dark:border-gray-700">
                <th scope="col" className={`${TH} w-[200px]`}>Student</th>
                <th scope="col" className={`${TH} w-[90px]`}>Year</th>
                <th scope="col" className={TH}>Why flagged</th>
                <th scope="col" className={`${TH} w-[150px]`}>Attendance, 8 wks</th>
                <th scope="col" className={`${TH} w-[140px]`}>Tutor</th>
                <th scope="col" className={`${TH} w-[120px]`}><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {risk.rows.map((r) => (
                <tr key={r.studentId} className="border-b border-[#F6F3EE] last:border-0 dark:border-gray-700">
                  <th scope="row" className="py-2.5 pr-3 text-left font-medium text-ink dark:text-white">
                    <span className="flex items-center gap-2.5">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: SEVERITY[r.severity].color }} aria-hidden="true" />
                      {r.name}
                      <span className="sr-only"> ({SEVERITY[r.severity].word})</span>
                    </span>
                  </th>
                  <td className="py-2.5 pr-3 text-ink-2 dark:text-gray-300">{r.year ?? "—"}</td>
                  <td className="py-2.5 pr-3">
                    {/* R2-2: two reasons and "+N more" keep a student to one or two lines; the rest stay for screen readers. */}
                    <ul className="flex flex-wrap gap-1.5">
                      {r.reasons.slice(0, REASONS_SHOWN).map((w) => (
                        <li key={w} className="rounded-[10px] bg-subtle px-2 py-0.5 text-xs text-ink dark:bg-gray-700 dark:text-gray-100">{w}</li>
                      ))}
                      {r.reasons.length > REASONS_SHOWN && (
                        <li className="px-1 py-0.5 text-xs text-ink-2 dark:text-gray-300" title={r.reasons.slice(REASONS_SHOWN).join(" · ")}>
                          <span aria-hidden="true">+{r.reasons.length - REASONS_SHOWN} more</span>
                          <span className="sr-only">{r.reasons.slice(REASONS_SHOWN).join(", ")}</span>
                        </li>
                      )}
                    </ul>
                  </td>
                  <td className="py-2.5 pr-3">
                    {r.weeks.length ? <AttendanceStrip weeks={r.weeks} /> : <span className="text-xs text-ink-3 dark:text-gray-400">None marked</span>}
                  </td>
                  <td className="py-2.5 pr-3 text-ink-2 dark:text-gray-300">{r.tutor ?? "—"}</td>
                  <td className="py-2.5">
                    {r.href && (
                      <Link
                        href={r.href}
                        aria-label={`Plan follow-up for ${r.name}`}
                        className="flex h-[34px] items-center justify-center rounded-[9px] border border-[#E8D3C2] px-2 text-xs font-medium text-[#A8531A] hover:border-[#C0601A] hover:text-[#7E3D12] dark:border-gray-600 dark:text-orange-300 [@media(pointer:coarse)]:h-11"
                      >
                        Plan follow-up
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function UnplacedCard({ unplaced }: { unplaced: SupervisorView["unplaced"] }) {
  return (
    <section className={`${CARD} flex flex-col gap-2`}>
      <CardHead
        title="Students without a level placement"
        note={unplaced.students.length > UNPLACED_SHOWN ? `${UNPLACED_SHOWN} of ${unplaced.students.length} shown` : `${unplaced.students.length} shown`}
      />
      <p className="text-sm text-ink-2 dark:text-gray-300">
        They get generic session plans until a tutor places them at a level after a diagnostic assessment.
      </p>
      <ul className="flex flex-col text-sm">
        {unplaced.students.slice(0, UNPLACED_SHOWN).map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-x-2">
            {unplaced.canPlace ? (
              <Link href={`/dashboard/tutor/students/${s.id}/assessment`} className={`${LINK} inline-flex min-h-11 min-w-11 items-center`}>
                {s.name}
              </Link>
            ) : (
              <span className="font-medium text-ink dark:text-white">{s.name}</span>
            )}
            <span className="text-ink-3 dark:text-gray-400">{s.email}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SupervisorAnalyticsView({ v }: { v: SupervisorView }) {
  const progress = <ProgressCard key="progress" progress={v.progress} />;
  const revenue = v.revenue ? <RevenueCard key="revenue" revenue={v.revenue} period={v.period} /> : null;
  const charts = v.financeFirst ? [revenue, progress] : [progress, revenue];

  return (
    <div className="flex flex-col gap-[22px]">
      <PageHeader
        eyebrow={v.eyebrow}
        title="Centre overview"
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Segmented
              label="Period"
              value={v.period}
              options={PERIODS.map((p) => ({ value: p.value, label: p.label, href: `${v.base}?period=${p.value}` }))}
            />
            {/* A file download, not a page: a plain link so the browser saves it (lib/supervisor/export.ts). */}
            <a href={`${EXPORT_HREF}?period=${v.period}`} download className={secondaryButton}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Export report
            </a>
          </div>
        }
      />

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-6">
        {v.kpis.map((k) => (
          <KpiTile key={k.label} k={k} />
        ))}
      </section>

      {v.pendingRefunds > 0 && (
        <Banner
          tone="warning"
          action={
            <Link href="/dashboard/supervisor/transactions?status=PENDING" className="inline-flex min-h-11 items-center">
              Review
            </Link>
          }
        >
          {v.pendingRefunds} refund request{v.pendingRefunds === 1 ? "" : "s"} waiting for a decision.
        </Banner>
      )}

      <div className={`grid grid-cols-1 gap-5 ${revenue ? "lg:grid-cols-2" : ""}`}>{charts}</div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <TutorCard tutors={v.tutors} href={v.tutorsHref} />
        <BacklogCard backlog={v.backlog} />
      </div>

      {v.risk && <RiskCard risk={v.risk} />}
      {v.unplaced.students.length > 0 && <UnplacedCard unplaced={v.unplaced} />}
    </div>
  );
}

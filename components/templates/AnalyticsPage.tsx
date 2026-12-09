// @featuretrace:page-templates — Template G (analytics): period switch + export, a KPI strip of up to 6, 2-up chart cards, then a drill-down.
// Layer: frontend
// Related: app/dashboard/supervisor/SupervisorAnalyticsView.tsx (the designed instance), components/charts/*
// Tests: tests/api/page-templates.test.ts
import type { ReactNode } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageBody } from "./PageBody";

export interface Kpi {
  label: string;
  value: ReactNode;
  /** "+4 % vs last term". */
  delta?: string;
  /** good → green, bad → amber, none → grey. */
  trend?: "good" | "bad" | "none";
  direction?: "up" | "down";
  /** R2-14: what the figure counts and for which period (tooltip + screen-reader text). */
  hint?: string;
}

export function KpiStrip({ kpis }: { kpis: Kpi[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => {
        const Icon = k.direction === "down" ? TrendingDown : TrendingUp;
        const tone = k.trend === "good" ? "text-need-ok dark:text-green-300" : k.trend === "bad" ? "text-amber-700 dark:text-amber-300" : "text-ink-3 dark:text-gray-400";
        return (
          <div key={k.label} title={k.hint} className="flex flex-col gap-1 rounded-card border border-line bg-white px-4 py-3.5 dark:border-gray-700 dark:bg-gray-800">
            <dt className="text-xs text-ink-2 dark:text-gray-300">
              {k.label}
              {k.hint && <span className="sr-only">: {k.hint}</span>}
            </dt>
            <dd className="text-[26px] font-semibold leading-tight text-ink dark:text-white">{k.value}</dd>
            {k.delta && (
              <dd className={`flex items-center gap-1 text-xs ${tone}`}>
                {k.trend !== "none" && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
                {k.delta}
              </dd>
            )}
          </div>
        );
      })}
    </dl>
  );
}

export function AnalyticsPage({ eyebrow, title, description, controls, kpis, charts, children }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; controls?: ReactNode; kpis?: Kpi[]; charts?: ReactNode; children?: ReactNode }) {
  return (
    <PageBody>
      <PageHeader eyebrow={eyebrow} title={title} description={description} actions={controls} />
      {kpis && kpis.length > 0 && <KpiStrip kpis={kpis} />}
      {charts && <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">{charts}</div>}
      {children}
    </PageBody>
  );
}

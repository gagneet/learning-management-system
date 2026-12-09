"use client";
// @featuretrace:assessment-risk — The full at-risk table (template B): kind tabs in the URL (?show=, UX-7c), one row per student with
// severity, why flagged, 8-week attendance, owner and the next step.
// Layer: frontend
// Data flow: page.tsx (loadRisk → mergeRiskKinds) → rows → filterRisk(show) → table
// Related: lib/supervisor/risk.ts
//          app/dashboard/supervisor/SupervisorAnalyticsView.tsx (the overview's top-5 card)
import Link from "next/link";
import { useUrlParam } from "@/components/list/useUrlParam";
import { Segmented } from "@/components/ui/Segmented";
import { AttendanceStrip } from "@/components/charts/AttendanceStrip";
import { DataTable, TD, TH } from "@/components/templates";
import { filterRisk, RISK_KIND_LABEL, RISK_KINDS, type FullRiskRow, type RiskKind } from "@/lib/supervisor/risk-view";

export interface RiskTableRow extends FullRiskRow {
  year: string | null;
  weeks: (boolean | "holiday")[];
  /** The student's assessment page (or the promotion page when a test is overdue). */
  action: { href: string; label: string } | null;
}

const TABS = ["all", ...RISK_KINDS] as const;
type Tab = (typeof TABS)[number];

const SEVERITY = {
  high: { color: "#C2362B", word: "High risk" },
  medium: { color: "#C0601A", word: "At risk" },
} as const;

export function AssessmentRiskClient({ rows }: { rows: RiskTableRow[] }) {
  const [show, setShow] = useUrlParam<Tab>("show", TABS, "all"); // in the URL so Back works (UX-7c)
  const visible = filterRisk(rows, show);
  const count = (k: Tab) => (k === "all" ? rows.length : rows.filter((r) => r.kinds.includes(k as RiskKind)).length);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="Show students"
          value={show}
          onChange={setShow}
          options={TABS.map((k) => ({
            value: k,
            label: `${k === "all" ? "All" : RISK_KIND_LABEL[k]} (${count(k)})`,
          }))}
        />
        <p role="status" className="ml-auto text-[13px] font-medium text-ink-2 dark:text-gray-200">
          {visible.length} student{visible.length === 1 ? "" : "s"}
        </p>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-card border border-line bg-white px-6 py-10 text-center dark:border-gray-700 dark:bg-gray-800">
          <p className="text-base text-ink dark:text-white">{rows.length === 0 ? "No students are flagged right now." : "No students in this group."}</p>
        </div>
      ) : (
        <DataTable caption="Students at risk, highest risk first" minWidth={920}>
          <thead>
            <tr>
              <th scope="col" className={`${TH} w-[220px]`}>Student</th>
              <th scope="col" className={`${TH} w-[90px]`}>Year</th>
              <th scope="col" className={TH}>Why flagged</th>
              <th scope="col" className={`${TH} w-[150px]`}>Attendance, 8 wks</th>
              <th scope="col" className={`${TH} w-[150px]`}>Owner</th>
              <th scope="col" className={`${TH} w-[150px]`}><span className="sr-only">Next step</span></th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.studentId}>
                <th scope="row" className={`${TD} text-left font-medium`}>
                  <span className="flex items-center gap-2.5">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: SEVERITY[r.severity].color }} aria-hidden="true" />
                    <span>
                      {r.name}
                      <span className="block text-xs font-normal text-ink-2 dark:text-gray-300">{SEVERITY[r.severity].word}</span>
                    </span>
                  </span>
                </th>
                <td className={`${TD} text-ink-2 dark:text-gray-300`}>{r.year ?? "—"}</td>
                <td className={TD}>
                  <ul className="flex flex-wrap gap-1.5">
                    {r.reasons.map((w) => (
                      <li key={w} className="rounded-[10px] bg-subtle px-2 py-0.5 text-xs text-ink dark:bg-gray-700 dark:text-gray-100">{w}</li>
                    ))}
                  </ul>
                </td>
                <td className={TD}>
                  {r.weeks.length ? <AttendanceStrip weeks={r.weeks} /> : <span className="text-xs text-ink-3 dark:text-gray-400">None marked</span>}
                </td>
                <td className={`${TD} text-ink-2 dark:text-gray-300`}>{r.tutor ?? "Unassigned"}</td>
                <td className={TD}>
                  {r.action && (
                    <Link
                      href={r.action.href}
                      aria-label={`${r.action.label} for ${r.name}`}
                      className="flex h-[34px] items-center justify-center rounded-[9px] border border-[#E8D3C2] px-2 text-xs font-medium text-[#A8531A] hover:border-[#C0601A] hover:text-[#7E3D12] dark:border-gray-600 dark:text-orange-300 [@media(pointer:coarse)]:h-11"
                    >
                      {r.action.label}
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </>
  );
}

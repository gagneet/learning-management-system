// @featuretrace:supervisor-risk — Pure risk shapes and helpers (kinds, merge, counts, filter); safe for client components.
// Layer: domain
// Related: lib/supervisor/risk.ts (loadRisk, the DB side, re-exports these)
import { mergeRisk, type RiskRow, type RiskSignal } from "@/lib/supervisor-analytics";

export const RISK_KINDS = ["behind", "no-progress", "needs-revision", "promotion-overdue", "attendance", "catch-up"] as const;
export type RiskKind = (typeof RISK_KINDS)[number];
export const RISK_KIND_LABEL: Record<RiskKind, string> = {
  behind: "2+ years behind",
  "no-progress": "No progress",
  "needs-revision": "Needs revision",
  "promotion-overdue": "Promotion overdue",
  attendance: "Missed sessions",
  "catch-up": "Catch-up overdue",
};

export interface KindedSignal extends RiskSignal {
  kind: RiskKind;
  /** Set on promotion-overdue signals: the subject to promote in. */
  promoteSubject?: string;
}

export interface FullRiskRow extends RiskRow {
  kinds: RiskKind[];
  promote: string | null;
}

/** mergeRisk (one row per student, highest risk first) plus which kinds flagged each student. */
export function mergeRiskKinds(signals: KindedSignal[]): FullRiskRow[] {
  const kinds = new Map<string, RiskKind[]>();
  const promote = new Map<string, string>();
  for (const s of signals) {
    const list = kinds.get(s.studentId) ?? [];
    if (!list.includes(s.kind)) list.push(s.kind);
    kinds.set(s.studentId, list);
    if (s.promoteSubject && !promote.has(s.studentId)) promote.set(s.studentId, s.promoteSubject);
  }
  return mergeRisk(signals).map((r) => ({ ...r, kinds: kinds.get(r.studentId) ?? [], promote: promote.get(r.studentId) ?? null }));
}

export function riskCounts(rows: FullRiskRow[]): Record<"all" | RiskKind, number> {
  const out = { all: rows.length } as Record<"all" | RiskKind, number>;
  for (const k of RISK_KINDS) out[k] = rows.filter((r) => r.kinds.includes(k)).length;
  return out;
}

export function filterRisk<T extends FullRiskRow>(rows: T[], show: "all" | RiskKind): T[] {
  return show === "all" ? rows : rows.filter((r) => r.kinds.includes(show));
}

export const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Every risk signal in scope (`centreId` undefined = all centres, SUPER_ADMIN), plus each student's last 8 weeks of attendance. */

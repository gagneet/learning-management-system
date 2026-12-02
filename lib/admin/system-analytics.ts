// @featuretrace:p7-admin — System analytics shaping: users by role as bars in role tints (fixed role order), course statuses in words.
// Layer: domain
// Data flow: prisma groupBy rows → roleBars / statusBars → app/admin/analytics/page.tsx (BarChart)
// Tests: tests/api/p7-admin-pages.test.ts
import { ROLE_TINTS } from "@/lib/design/tokens";
import { roleLabel } from "@/lib/navigation";

const ROLE_ORDER = ["STUDENT", "PARENT", "TEACHER", "ASSESSOR", "CENTER_SUPERVISOR", "CENTER_ADMIN", "FINANCE_ADMIN", "SUPER_ADMIN"];
const STATUS_COLOR: Record<string, string> = { PUBLISHED: "#2E7D4F", DRAFT: "#E3A26B", ARCHIVED: "#9AA0A8" };

export interface LabelledBar {
  label: string;
  value: number;
  color: string;
}

export function roleBars(rows: { role: string; _count: number }[]): LabelledBar[] {
  const rank = (r: string) => (ROLE_ORDER.indexOf(r) === -1 ? ROLE_ORDER.length : ROLE_ORDER.indexOf(r));
  return [...rows]
    .sort((a, b) => rank(a.role) - rank(b.role))
    .map((r) => ({ label: roleLabel(r.role), value: r._count, color: ROLE_TINTS[r.role]?.bar ?? "#6B7280" }));
}

export function statusBars(rows: { status: string; _count: number }[]): LabelledBar[] {
  const order = ["PUBLISHED", "DRAFT", "ARCHIVED"];
  return [...rows]
    .sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))
    .map((r) => ({ label: r.status.charAt(0) + r.status.slice(1).toLowerCase(), value: r._count, color: STATUS_COLOR[r.status] ?? "#6B7280" }));
}

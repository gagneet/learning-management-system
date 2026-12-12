// AUD-simplify-2: API routes that nothing in the app called are gone, so Next answers 404 for them.
// Layer: test
// Data flow: tests → app/api file tree (global)
// Related: tasks/archive/audit/AUD-simplify-2.md
import { existsSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../..");
const exists = (p: string) => existsSync(path.join(ROOT, p));

const RETIRED = [
  "app/api/gamification/award-badge", // badges are earned only through awardBadgesFor()
  "app/api/gamification/award-xp",
  "app/api/v1/assessment-grid",
  "app/api/v1/assessment-kpis",
  "app/api/academic/sessions/by-date",
  "app/api/v1/students/[id]/next-content",
  "app/api/v1/students/[id]/assessments",
  "app/api/sessions/[id]/video/create",
  "app/api/sessions/[id]/video/token",
  "app/api/governance/approvals/route.ts", // approve and reject stay
];

describe("retired API routes", () => {
  it.each(RETIRED)("%s no longer exists", (p) => {
    expect(exists(p.endsWith(".ts") ? p : `${p}/route.ts`)).toBe(false);
  });

  it("the approval decisions the approvals page calls still exist", () => {
    expect(exists("app/api/governance/approvals/[id]/approve/route.ts")).toBe(true);
    expect(exists("app/api/governance/approvals/[id]/reject/route.ts")).toBe(true);
  });
});

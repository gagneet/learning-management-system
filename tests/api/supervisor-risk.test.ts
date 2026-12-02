// @featuretrace:assessment-risk — Students at risk: signals merged per student, with the kinds kept for the URL tabs.
// Layer: test
// Related: lib/supervisor/risk.ts
import { mergeRiskKinds, riskCounts, filterRisk, type KindedSignal } from "@/lib/supervisor/risk";

const sig = (studentId: string, kind: KindedSignal["kind"], reason: string, extra: Partial<KindedSignal> = {}): KindedSignal => ({
  studentId, name: studentId.toUpperCase(), reason, tutor: null, kind, ...extra,
});

describe("mergeRiskKinds", () => {
  const rows = mergeRiskKinds([
    sig("a", "no-progress", "No numeracy lessons in 14+ days", { tutor: "Priya" }),
    sig("a", "attendance", "Missed 3 sessions"),
    sig("b", "promotion-overdue", "Reading promotion test overdue", { promoteSubject: "READING" }),
    sig("b", "promotion-overdue", "Reading promotion test overdue", { promoteSubject: "READING" }),
  ]);

  it("one row per student, highest risk first, kinds and owner kept", () => {
    expect(rows.map((r) => r.studentId)).toEqual(["a", "b"]);
    expect(rows[0]).toMatchObject({ severity: "high", tutor: "Priya", kinds: ["no-progress", "attendance"] });
    expect(rows[1]).toMatchObject({ severity: "medium", reasons: ["Reading promotion test overdue"], promote: "READING" });
  });

  it("counts and filters by kind", () => {
    expect(riskCounts(rows)).toMatchObject({ all: 2, "no-progress": 1, "promotion-overdue": 1, "needs-revision": 0 });
    expect(filterRisk(rows, "promotion-overdue").map((r) => r.studentId)).toEqual(["b"]);
    expect(filterRisk(rows, "all")).toHaveLength(2);
  });
});

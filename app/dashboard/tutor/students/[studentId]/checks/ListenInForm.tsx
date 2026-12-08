"use client";
// @featuretrace:skill-map — Listen-in Check: the tutor taps each item right or not yet while the student answers aloud.
// Layer: frontend
// Data flow: prompts → taps → POST /api/v1/skill-checks (kind LISTEN_IN) → score and the step to teach (centre-scoped)
// Related: app/api/v1/skill-checks/route.ts
//          lib/curriculum/listen-in.ts
// Tests: tests/api/skill-checks.test.ts
import Link from "next/link";
import { useState } from "react";
import { primaryButton, secondaryButton } from "@/components/templates";
import { Card } from "@/components/ui/Card";

export function ListenInForm({ studentId, back, code, prompts }: { studentId: string; back: string; code: string; prompts: string[] }) {
  const [marks, setMarks] = useState<boolean[]>(() => prompts.map(() => false));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ score: number; total: number; percent: number; gaps: string[] } | null>(null);
  const right = marks.filter(Boolean).length;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/skill-checks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentId, kind: "LISTEN_IN", code, answers: marks }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save this check");
      setResult(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save this check");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <Card className="p-5">
        <div role="status">
          <p className="font-mono text-xs text-ink-3 dark:text-gray-400">{code}</p>
          <h2 className="mt-1 text-lg font-semibold text-ink dark:text-white">{result.score} of {result.total} ({result.percent}%)</h2>
          <p className="mt-1 text-sm text-ink dark:text-gray-100">
            {result.gaps.length > 0 ? <>Teach this step next: <span className="font-mono text-xs">{result.gaps.join(", ")}</span></> : "Secure: move on to the next step."}
          </p>
        </div>
        <p className="mt-4"><Link href={back} className={secondaryButton}>Back to checks</Link></p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {prompts.map((p, i) => (
          <li key={p}>
            <button
              type="button"
              aria-pressed={marks[i]}
              aria-label={`${p}: ${marks[i] ? "right" : "not yet"}`}
              onClick={() => setMarks((m) => m.map((v, j) => (j === i ? !v : v)))}
              className={`flex min-h-[64px] w-full flex-col items-center justify-center rounded-card border-2 px-2 py-2 font-read text-2xl ${marks[i] ? "border-[#2E7D4F] bg-[#E9F5EE] text-ink dark:bg-green-900/40 dark:text-white" : "border-line bg-paper text-ink dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"}`}
            >
              {p}
              <span className="text-xs font-sans text-ink-2 dark:text-gray-300">{marks[i] ? "✓ right" : "not yet"}</span>
            </button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      <p className="text-sm text-ink-2 dark:text-gray-300">{right} of {prompts.length} right. Tap an item when the student gets it right first time; leave the rest.</p>
      <p className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => void save()} className={primaryButton}>{busy ? "Saving…" : "Save result"}</button>
        <Link href={back} className={secondaryButton}>Cancel</Link>
      </p>
    </div>
  );
}

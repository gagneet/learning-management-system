"use client";
// @featuretrace:tutoring-plan — Each student's plan for a session; the tutor reorders, retitles, re-times, skips or marks items.
// @featuretrace:carry-over — WF-3d: "Carried over from Tue 8 Dec" beside a carried plan item.
// Layer: frontend
// Data flow: session page props → PATCH /api/academic/plan-items/[id] → router.refresh (centre-scoped)
// Related: app/api/academic/plan-items/[id]/route.ts
//          app/dashboard/tutor/sessions/[id]/page.tsx
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PlanItemKind, PlanItemStatus } from "@prisma/client";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Banner } from "@/components/ui/Banner";

export interface PlanItemView {
  id: string;
  order: number;
  kind: PlanItemKind;
  title: string;
  startMinute: number;
  plannedMinutes: number;
  status: PlanItemStatus;
  /** WF-3d: "Tue 8 Dec" when this item was carried over from an earlier session (centre time). */
  carriedFrom?: string | null;
  /** WF-7: written work the student says they finished, with no photo of it (tutor's view only). */
  saysFinished?: boolean;
}
export interface StudentPlanView {
  enrollmentId: string;
  studentName: string;
  level: string | null;
  items: PlanItemView[];
}

// Tinted chips; ink ≥ 4.5:1 on its tint (same tints as the subject chips).
const KIND: Record<PlanItemKind, { label: string; cls: string }> = {
  TUTOR_LED: { label: "With tutor", cls: "bg-[#F8EAF2] text-[#A23B7A] dark:bg-pink-950/50 dark:text-pink-200" },
  COMPUTER: { label: "Computer", cls: "bg-[#EAF0FA] text-[#1E4A94] dark:bg-blue-950/50 dark:text-blue-200" },
  WRITTEN: { label: "Written", cls: "bg-[#FCF5DD] text-[#6B4E05] dark:bg-amber-950/50 dark:text-amber-200" },
};
const STATUS: Record<PlanItemStatus, string> = { TODO: "To do", IN_PROGRESS: "Working", DONE: "Done", SKIPPED: "Skipped" };
const btn =
  "inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-line bg-white px-2 text-xs font-medium text-ink hover:bg-subtle disabled:opacity-40 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-700 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:min-w-11";

export default function PlanEditor({ plans }: { plans: StudentPlanView[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function patch(id: string, body: Record<string, unknown>): Promise<void> {
    setBusy(id);
    setError(null);
    const res = await fetch(`/api/academic/plan-items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not update the plan");
    setBusy(null);
    router.refresh();
  }

  if (plans.length === 0) {
    return <p className="rounded-card border border-line bg-white px-5 py-4 text-sm text-ink-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">No students in this session yet.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {error && <Banner tone="danger" className="lg:col-span-2">{error}</Banner>}
      {plans.map((p) => (
        <section key={p.enrollmentId} aria-label={`Plan for ${p.studentName}`} className="rounded-card border border-line bg-white px-4 py-4 dark:border-gray-700 dark:bg-gray-800">
          <h3 className="text-sm font-semibold text-ink dark:text-white">
            {p.studentName}
            {/* The space keeps the name and level apart for screen readers and copied text ("Leo Okafor mathematics…"). */}
            {p.level && <>{" "}<span className="ml-2 text-xs font-normal capitalize text-ink-2 dark:text-gray-300">{p.level}</span></>}
          </h3>
          <ol className="mt-3 flex flex-col gap-2">
            {p.items.map((item, n) => (
              <li key={item.id} data-testid="plan-item" className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-2 text-[13px] first:border-t-0 first:pt-0 dark:border-gray-700">
                <span className="w-[72px] font-mono text-xs text-ink-2 dark:text-gray-300">
                  +{item.startMinute}–{item.startMinute + item.plannedMinutes}m
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${KIND[item.kind].cls}`}>{KIND[item.kind].label}</span>
                <span className={`min-w-32 flex-1 ${item.status === "SKIPPED" ? "text-ink-3 line-through dark:text-gray-400" : "text-ink dark:text-white"}`}>
                  {item.title}
                  {item.carriedFrom && <span className="ml-2 text-xs text-ink-2 dark:text-gray-300">Carried over from {item.carriedFrom}</span>}
                </span>
                <span className="text-xs text-ink-2 dark:text-gray-300">{STATUS[item.status]}</span>
                <label className="sr-only" htmlFor={`min-${item.id}`}>Minutes for {item.title}</label>
                <input
                  id={`min-${item.id}`}
                  type="number"
                  min={1}
                  max={240}
                  defaultValue={item.plannedMinutes}
                  onBlur={(e) => Number(e.target.value) !== item.plannedMinutes && patch(item.id, { plannedMinutes: Number(e.target.value) })}
                  className="h-8 w-16 rounded-lg border border-line bg-white px-2 font-mono text-xs text-ink dark:border-gray-600 dark:bg-gray-900 dark:text-white [@media(pointer:coarse)]:h-11"
                />
                <button type="button" className={btn} disabled={busy !== null || n === 0} onClick={() => patch(item.id, { move: "up" })} aria-label={`Move ${item.title} up`}><ArrowUp className="h-3.5 w-3.5" aria-hidden="true" /></button>
                <button type="button" className={btn} disabled={busy !== null || n === p.items.length - 1} onClick={() => patch(item.id, { move: "down" })} aria-label={`Move ${item.title} down`}><ArrowDown className="h-3.5 w-3.5" aria-hidden="true" /></button>
                {item.status === "SKIPPED" ? (
                  <button type="button" className={btn} disabled={busy !== null} aria-label={`Restore: ${item.title}, ${p.studentName}`} onClick={() => patch(item.id, { status: "TODO" })}>Restore</button>
                ) : item.status !== "DONE" ? (
                  <>
                    <button type="button" className={btn} disabled={busy !== null} aria-label={`Done: ${item.title}, ${p.studentName}`} onClick={() => patch(item.id, { status: "DONE" })}>Done</button>
                    <button type="button" className={btn} disabled={busy !== null} aria-label={`Skip: ${item.title}, ${p.studentName}`} onClick={() => patch(item.id, { status: "SKIPPED" })}>Skip</button>
                  </>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

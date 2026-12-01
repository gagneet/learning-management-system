"use client";
// @featuretrace:tutoring-plan — Each student's plan for a session; the tutor reorders, retitles, re-times, skips or marks items.
// Layer: frontend
// Data flow: session page props → PATCH /api/academic/plan-items/[id] → router.refresh (centre-scoped)
// Related: app/api/academic/plan-items/[id]/route.ts
//          app/dashboard/tutor/sessions/[id]/page.tsx
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PlanItemKind, PlanItemStatus } from "@prisma/client";

export interface PlanItemView {
  id: string;
  order: number;
  kind: PlanItemKind;
  title: string;
  startMinute: number;
  plannedMinutes: number;
  status: PlanItemStatus;
}
export interface StudentPlanView {
  enrollmentId: string;
  studentName: string;
  level: string | null;
  items: PlanItemView[];
}

const KIND: Record<PlanItemKind, { label: string; cls: string }> = {
  TUTOR_LED: { label: "With tutor", cls: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200" },
  COMPUTER: { label: "Computer", cls: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200" },
  WRITTEN: { label: "Written", cls: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200" },
};
const STATUS: Record<PlanItemStatus, string> = { TODO: "To do", IN_PROGRESS: "Working", DONE: "Done", SKIPPED: "Skipped" };
const btn =
  "rounded px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:text-gray-200 dark:hover:bg-gray-700";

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

  if (plans.length === 0) return <p className="text-gray-500 dark:text-gray-400">No students in this session yet.</p>;

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {plans.map((p) => (
        <section key={p.enrollmentId} aria-label={`Plan for ${p.studentName}`} className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white">
            {p.studentName}
            {p.level && <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">{p.level}</span>}
          </h3>
          <ol className="mt-3 space-y-2">
            {p.items.map((item, n) => (
              <li key={item.id} data-testid="plan-item" className="flex flex-wrap items-center gap-2 text-sm">
                <span className="w-16 text-gray-500 dark:text-gray-400">
                  +{item.startMinute}–{item.startMinute + item.plannedMinutes}m
                </span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${KIND[item.kind].cls}`}>{KIND[item.kind].label}</span>
                <span className={`flex-1 ${item.status === "SKIPPED" ? "text-gray-400 line-through" : "text-gray-900 dark:text-white"}`}>
                  {item.title}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">{STATUS[item.status]}</span>
                <label className="sr-only" htmlFor={`min-${item.id}`}>Minutes for {item.title}</label>
                <input
                  id={`min-${item.id}`}
                  type="number"
                  min={1}
                  max={240}
                  defaultValue={item.plannedMinutes}
                  onBlur={(e) => Number(e.target.value) !== item.plannedMinutes && patch(item.id, { plannedMinutes: Number(e.target.value) })}
                  className="w-16 rounded border border-gray-300 px-1 py-0.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                />
                <button type="button" className={btn} disabled={busy !== null || n === 0} onClick={() => patch(item.id, { move: "up" })} aria-label={`Move ${item.title} up`}>↑</button>
                <button type="button" className={btn} disabled={busy !== null || n === p.items.length - 1} onClick={() => patch(item.id, { move: "down" })} aria-label={`Move ${item.title} down`}>↓</button>
                {item.status === "SKIPPED" ? (
                  <button type="button" className={btn} disabled={busy !== null} onClick={() => patch(item.id, { status: "TODO" })}>Restore</button>
                ) : item.status !== "DONE" ? (
                  <>
                    <button type="button" className={btn} disabled={busy !== null} onClick={() => patch(item.id, { status: "DONE" })}>Done</button>
                    <button type="button" className={btn} disabled={busy !== null} onClick={() => patch(item.id, { status: "SKIPPED" })}>Skip</button>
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

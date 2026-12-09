"use client";
// @featuretrace:student-pages — R2-7: one goal's actions for its student: done / undo, edit (14+), remove with undo (14+).
// Layer: frontend
// Data flow: buttons → PATCH / DELETE /api/v1/student-goals/[id] (own goal; the API checks age and dates) → router.refresh (centre-scoped)
// Related: components/student-pages/GoalsView.tsx, app/api/v1/student-goals/[id]/route.ts, lib/student-pages.ts (goalFields)
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates";

const UNDO_MS = 6000;

export default function GoalActions({
  id, text, achieved, targetKey, todayKey, canEdit,
}: {
  id: string;
  text: string;
  achieved: boolean;
  /** "2026-12-20" or null. */
  targetKey: string | null;
  /** Today in the centre's zone: the earliest date the form allows. */
  todayKey: string;
  /** Ages 14+ edit and remove; younger students tick off tutor-set goals only. */
  canEdit: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);
  const [date, setDate] = useState(targetKey ?? "");
  const [removing, setRemoving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function send(method: "PATCH" | "DELETE", body?: object): Promise<boolean> {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/v1/student-goals/${id}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        setError(((await res.json().catch(() => ({}))) as { error?: string }).error || "Couldn't save that. Try again.");
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setError("No connection. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function save(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (await send("PATCH", { goalText: draft.trim(), targetDate: date })) setEditing(false);
  }

  function remove(): void {
    setRemoving(true);
    timer.current = setTimeout(async () => {
      timer.current = null;
      // A failed delete brings the goal back with the error, so the student can try again.
      if (!(await send("DELETE"))) setRemoving(false);
    }, UNDO_MS);
  }

  function undoRemove(): void {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setRemoving(false);
  }

  if (removing) {
    return (
      <p role="status" className="flex flex-wrap items-center gap-3 text-sm text-ink-2 dark:text-gray-300">
        Goal removed.
        {/* Once the delete is on its way, undo can no longer stop it. */}
        <button type="button" onClick={undoRemove} disabled={busy} className={secondaryButton}>Undo</button>
      </p>
    );
  }

  if (editing) {
    return (
      <form onSubmit={save} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`goal-${id}-text`} className={labelClass}>Your goal</label>
          <textarea id={`goal-${id}-text`} required rows={2} maxLength={500} value={draft} onChange={(e) => setDraft(e.target.value)} className={`${inputClass} font-read`} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`goal-${id}-date`} className={labelClass}>By when (optional)</label>
          <input id={`goal-${id}-date`} type="date" min={todayKey} value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
        </div>
        {error && <p role="alert" className="text-sm text-[#9B2A20] dark:text-red-300">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={busy || !draft.trim()} className={primaryButton}>{busy ? "Saving…" : "Save"}</button>
          <button type="button" onClick={() => setEditing(false)} className={secondaryButton}>Cancel</button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void send("PATCH", { isAchieved: !achieved })}
          aria-label={achieved ? `Mark '${text}' as not done` : `Mark '${text}' as done`}
          className={achieved ? secondaryButton : primaryButton}
        >
          {achieved ? "Undo done" : "Done"}
        </button>
        {canEdit && !achieved && (
          <button type="button" onClick={() => setEditing(true)} aria-label={`Edit '${text}'`} className={secondaryButton}>Edit</button>
        )}
        {canEdit && (
          <button type="button" onClick={remove} aria-label={`Remove '${text}'`} className={secondaryButton}>Remove</button>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-[#9B2A20] dark:text-red-300">{error}</p>}
    </div>
  );
}

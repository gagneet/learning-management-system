"use client";
// @featuretrace:student-pages — Ages 14+ set their own goal: text, kind, optional date → POST /api/v1/student-goals → refresh.
// Layer: frontend
// Data flow: form → POST /api/v1/student-goals (own id; the API refuses under-14s) → router.refresh
// Related: components/student-pages/GoalsView.tsx, app/api/v1/student-goals/route.ts
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { FormSection, inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates";

export default function NewGoalForm({ studentId, todayKey }: { studentId: string; todayKey: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [goalText, setGoalText] = useState("");
  const [category, setCategory] = useState("ACADEMIC");
  const [targetDate, setTargetDate] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/student-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, goalText: goalText.trim(), category, targetDate: targetDate || undefined }),
      });
      if (!res.ok) {
        setError(((await res.json().catch(() => ({}))) as { error?: string }).error || "Couldn't save the goal. Try again.");
        return;
      }
      setGoalText("");
      setCategory("ACADEMIC");
      setTargetDate("");
      setOpen(false);
      router.refresh();
    } catch {
      setError("No connection. Try again.");
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${primaryButton} self-start`}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Set a new goal
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="max-w-[640px]">
      <FormSection title="New goal" description="Make it something you can tick off.">
        {error && (
          <p role="alert" className="text-sm text-[#9B2A20] dark:text-red-300">
            {error}
          </p>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="goal-text" className={labelClass}>Your goal</label>
          <textarea id="goal-text" required rows={3} maxLength={500} value={goalText} onChange={(e) => setGoalText(e.target.value)} className={`${inputClass} font-read`} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="goal-category" className={labelClass}>Kind of goal</label>
            <select id="goal-category" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              <option value="ACADEMIC">Learning</option>
              <option value="PERSONAL">Personal</option>
              <option value="SKILL">Skill</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="goal-date" className={labelClass}>By when (optional)</label>
            <input id="goal-date" type="date" min={todayKey} value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={saving || !goalText.trim()} className={primaryButton}>
            {saving ? "Saving…" : "Save goal"}
          </button>
          <button type="button" onClick={() => setOpen(false)} className={secondaryButton}>
            Cancel
          </button>
        </div>
      </FormSection>
    </form>
  );
}

"use client";
// @featuretrace:skill-map — Platform admin's inline editor for one step: title, goal, curriculum codes, on/off.
// Layer: frontend
// Data flow: form → PATCH /api/v1/skill-steps/[code] → router.refresh() (global)
// Related: app/api/v1/skill-steps/[code]/route.ts
// Tests: tests/api/skill-steps.test.ts
import { useRouter } from "next/navigation";
import { useState } from "react";
import { inputClass, labelClass, primaryButton } from "@/components/templates";

export function StepEditor({ code, title, goal, codes, isActive }: { code: string; title: string; goal: string; codes: string[]; isActive: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState({ title, goal, codes: codes.join(", "), isActive });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/v1/skill-steps/${code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: form.title, goal: form.goal, isActive: form.isActive, curriculumCodes: form.codes.split(",").map((c) => c.trim()).filter(Boolean) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save");
      setMessage({ ok: true, text: "Saved." });
      router.refresh();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not save" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="mt-3 grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <label className={labelClass}>
        Title
        <input className={inputClass} value={form.title} maxLength={120} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </label>
      <label className={labelClass}>
        Curriculum codes (v9.0, comma-separated)
        <input className={`${inputClass} font-mono`} value={form.codes} onChange={(e) => setForm({ ...form, codes: e.target.value })} />
      </label>
      <label className={`${labelClass} sm:col-span-2`}>
        Goal
        <input className={inputClass} value={form.goal} maxLength={300} onChange={(e) => setForm({ ...form, goal: e.target.value })} />
      </label>
      <label className="flex min-h-[44px] items-center gap-3 text-sm text-ink dark:text-gray-100">
        <input type="checkbox" className="h-5 w-5" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
        Offered to tutors and planned in lessons
      </label>
      <p className="flex items-center gap-3 sm:justify-end">
        {message && <span role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-ink-2 dark:text-gray-300" : "text-red-700 dark:text-red-300"}`}>{message.text}</span>}
        <button type="submit" disabled={busy} className={primaryButton}>{busy ? "Saving…" : "Save step"}</button>
      </p>
    </form>
  );
}

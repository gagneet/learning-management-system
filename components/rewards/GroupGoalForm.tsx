"use client";
// @featuretrace:group-goals — AUD-ui-6: "Set a group goal" / "Change the goal" for the session's class this week.
// Layer: frontend
// Data flow: tutor session page → POST /api/v1/group-goals { classId, title, target } → router.refresh (centre-scoped)
// Related: app/api/v1/group-goals/route.ts
//          app/dashboard/tutor/sessions/[id]/page.tsx
// Tests: tests/api/group-goals.test.ts
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { inputClass, labelClass, primaryButton } from "@/components/templates";
import { SaveStatus, type SaveState } from "@/components/templates/SaveStatus";

export default function GroupGoalForm({ classId, current }: { classId: string; current: { title: string; target: number } | null }) {
  const router = useRouter();
  const [title, setTitle] = useState(current?.title ?? "");
  const [target, setTarget] = useState(String(current?.target ?? ""));
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    try {
      const res = await fetch("/api/v1/group-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId, title, target: Number(target) }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setStatus({ kind: "error", message: json.error ?? "That didn't work. Try again." });
        return;
      }
      setStatus({ kind: "saved", message: current ? "Goal changed." : "Goal set. Each student has been told." });
      router.refresh();
    } catch {
      setStatus({ kind: "error", message: "No connection. Check the network and try again." });
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <div>
        <label htmlFor="goal-title" className={labelClass}>Goal</label>
        <input id="goal-title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Master 12 lessons together" className={inputClass} />
      </div>
      <div>
        <label htmlFor="goal-target" className={labelClass}>Lessons to master together this week</label>
        <input id="goal-target" type="number" inputMode="numeric" required min={1} max={500} value={target} onChange={(e) => setTarget(e.target.value)} className={inputClass} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={status.kind === "saving"} className={primaryButton}>
          {status.kind === "saving" ? "Saving…" : current ? "Change the goal" : "Set a group goal"}
        </button>
        <SaveStatus state={status} />
      </div>
    </form>
  );
}

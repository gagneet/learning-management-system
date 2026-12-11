"use client";
// @featuretrace:tutor-student-scope — Centre switch (AUD-logic-3): tutors see every student in the centre, or only their own.
// Layer: frontend
// Data flow: this form → PUT /api/academic/centre-settings/tutor-student-scope → Center.settings.tutorsSeeOwnStudentsOnly (centre-scoped)
// Related: app/admin/settings/page.tsx, lib/tutor-student-access.ts
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SaveBar, primaryButton } from "@/components/templates";
import { SaveStatus, type SaveState } from "@/components/templates/SaveStatus";
import { checkBox, checkHint, checkRow } from "@/components/GamificationSettingsForm";
import { centreQuery } from "@/lib/tenancy";

export default function TutorStudentScopeForm({ initial, centreId }: { initial: boolean; centreId?: string }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const res = await fetch(`/api/academic/centre-settings/tutor-student-scope${centreQuery(centreId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tutorsSeeOwnStudentsOnly: on }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatus({ kind: "error", message: json.error ?? "Could not save settings" });
      return;
    }
    setStatus({ kind: "saved", message: "Tutor access saved." });
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className={checkRow}>
        <input type="checkbox" className={checkBox} checked={on} onChange={(e) => setOn(e.target.checked)} />
        <span>
          <span className="block text-sm font-medium">Tutors see only their own students</span>
          <span className={checkHint}>
            Off: a tutor can open any student in the centre, with their homework, goals, notes and assessments. On: only
            students in their courses or booked into their sessions. Centre admins, supervisors and the assessor always see
            every student.
          </span>
        </span>
      </label>
      <SaveBar status={<SaveStatus state={status} />}>
        <button type="submit" disabled={status.kind === "saving"} className={primaryButton}>
          {status.kind === "saving" ? "Saving…" : "Save tutor access"}
        </button>
      </SaveBar>
    </form>
  );
}

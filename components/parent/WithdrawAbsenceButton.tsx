"use client";
// @featuretrace:parent-absence — WF-14: "{child} can come after all": takes back the parent's own absence report before the
// session starts (DELETE /api/v1/absences); the catch-up made for it is withdrawn and the tutor's run-sheet counts them again.
// Layer: frontend
// Data flow: ParentSessionDetail / ParentSessionsView rows → DELETE /api/v1/absences {sessionId, studentId} → router.refresh() (centre-scoped)
// Related: app/api/v1/absences/route.ts
//          components/parent/ReportAbsenceButton.tsx
// Tests: tests/api/parent-absence-withdraw.test.ts, tests/api/parent-session.test.ts (render)
import { useState } from "react";
import { useRouter } from "next/navigation";
import { secondaryButton } from "@/components/templates/FormPage";

/** `notice` (WF-14b): the parent said late / joining online; the button takes that back instead. */
export default function WithdrawAbsenceButton({
  sessionId, studentId, childName, notice, sessionLabel,
}: {
  sessionId: string;
  studentId: string;
  childName: string;
  notice?: string | null;
  /** R2-10: names the session, so two "Take back" buttons on one page are told apart ("Thu 10 Dec · 4:00 PM · Maths"). */
  sessionLabel?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const words = notice ? `Take back "${notice}"` : `${childName} can come after all`;

  const withdraw = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/absences", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, studentId }),
      });
      if (!res.ok) {
        setError(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Couldn't change that. Please try again.");
        return;
      }
      router.refresh();
    } catch {
      setError("Couldn't reach the centre. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={withdraw}
        disabled={busy}
        className={secondaryButton}
        // The name keeps the visible words first (label in name) and adds the session.
        aria-label={sessionLabel ? `${busy ? "Saving…" : words}: ${sessionLabel}` : undefined}
      >
        {busy ? "Saving…" : words}
      </button>
      {error && (
        <span role="alert" className="text-[13px] text-[#B42318] dark:text-red-300">
          {error}
        </span>
      )}
    </span>
  );
}

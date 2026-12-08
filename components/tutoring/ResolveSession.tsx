"use client";
// @featuretrace:todays-sessions — WF-5: a session whose time passed without anyone pressing Start. Its tutor (session page) or a centre
// leader (Today in the centre) says whether it ran: "It ran" → Completed (register due), "It did not run" → Cancelled (asked twice).
// Layer: frontend
// Data flow: button → PUT /api/academic/sessions/[id] {status} (SCHEDULED → COMPLETED | CANCELLED, audited) → register page or router.refresh (centre-scoped)
// Related: lib/tutoring/run-sheet.ts (neverStarted)
//          app/dashboard/tutor/sessions/[id]/page.tsx
//          app/dashboard/supervisor/today/page.tsx (today's rows, and "Not started on earlier days")
//          scripts/remindUnresolvedSessions.ts (the daily reminder that leads here)
// Tests: tests/api/todays-sessions.test.ts (neverStarted, the "resolve" check), tests/api/resolve-session.test.ts (both answers, the two-step cancel, errors)
import { useState } from "react";
import { useRouter } from "next/navigation";

const BTN =
  "inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-[10px] border px-3.5 text-[13px] font-medium transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-[3px] focus-visible:ring-role-tutor/40 disabled:opacity-50";
const OUTLINE = `${BTN} border-line-hover bg-white text-ink hover:bg-subtle dark:border-gray-600 dark:bg-gray-900 dark:text-white dark:hover:bg-gray-700`;
const PRIMARY = `${BTN} border-transparent bg-role-tutor text-white hover:bg-[#2A58A6]`;
const DANGER = `${BTN} border-transparent bg-[#C2362B] text-white hover:bg-[#9B2A20]`;

export default function ResolveSession({
  sessionId,
  title,
  registerHref,
}: {
  sessionId: string;
  /** Session title, for the buttons' accessible names. */
  title: string;
  /** Where "It ran" goes next (the tutor's register). Omit to stay on the page. */
  registerHref?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function resolve(status: "COMPLETED" | "CANCELLED"): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/academic/sessions/${sessionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Couldn't save that. Please try again.");
        return;
      }
      setConfirmCancel(false);
      if (status === "COMPLETED" && registerHref) router.push(registerHref);
      else router.refresh();
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {confirmCancel ? (
        <div role="group" aria-label={`Cancel ${title}?`} className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-medium text-ink dark:text-white">Mark as not run? Students and parents will see it as cancelled.</span>
          <button type="button" autoFocus disabled={busy} onClick={() => setConfirmCancel(false)} className={OUTLINE}>
            Back
          </button>
          <button type="button" disabled={busy} onClick={() => resolve("CANCELLED")} className={DANGER}>
            Yes, it did not run
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={busy} onClick={() => resolve("COMPLETED")} aria-label={`It ran: ${title}`} className={PRIMARY}>
            {registerHref ? "It ran: take the register" : "It ran"}
          </button>
          <button type="button" disabled={busy} onClick={() => setConfirmCancel(true)} aria-label={`It did not run: ${title}`} className={OUTLINE}>
            It did not run
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-[13px] text-[#9B2A20] dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

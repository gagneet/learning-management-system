"use client";
// @featuretrace:parent-session — WF-14: "Ask about this session": a short question to the session's tutor, as a ticket the server
// names (child, session, tutor) and assigns to that tutor. Parent-facing types only: Question or Complaint.
// Layer: frontend
// Data flow: ParentSessionDetail → POST /api/tickets {sessionId, studentId, type, priority, description} → the ticket page (centre-scoped)
// Related: app/api/tickets/route.ts
//          components/tickets/ticketUi.ts (PARENT_TICKET_TYPES)
// Tests: tests/api/parent-session-ticket.test.ts, tests/api/parent-session.test.ts (render)
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { PARENT_TICKET_TYPES, ticketTypeWord } from "@/components/tickets/ticketUi";
import { inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates/FormPage";

export default function AskAboutSession({ sessionId, studentId, childName }: { sessionId: string; studentId: string; childName: string }) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={secondaryButton} aria-label={`Ask about this session (${childName})`}>
        Ask about this session
      </button>
    );
  }

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, studentId, type: form.get("type"), priority: "MEDIUM", description: form.get("description") }),
      });
      const data = (await res.json().catch(() => null)) as { ticket?: { id: string }; error?: string } | null;
      if (!res.ok || !data?.ticket) {
        setError(data?.error ?? "Couldn't send your question. Please try again.");
        return;
      }
      router.push(`/dashboard/parent/tickets/${data.ticket.id}`);
    } catch {
      setError("Couldn't reach the centre. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-3" aria-label={`Ask about this session (${childName})`}>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-type`} className={labelClass}>Kind of message</label>
        <select id={`${id}-type`} name="type" defaultValue="GENERAL" className={inputClass}>
          {PARENT_TICKET_TYPES.map((t) => (
            <option key={t} value={t}>{ticketTypeWord(t, true)}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-description`} className={labelClass}>Your question for the tutor</label>
        <textarea id={`${id}-description`} name="description" required minLength={10} maxLength={1500} rows={4} className={inputClass} />
      </div>
      {error && (
        <p role="alert" className="text-sm text-[#B42318] dark:text-red-300">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Sending…" : "Send to the tutor"}
        </button>
        <button type="button" onClick={() => setOpen(false)} disabled={busy} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </form>
  );
}

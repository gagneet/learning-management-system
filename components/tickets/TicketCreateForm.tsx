"use client";
// @featuretrace:tickets — New-ticket form (opens from the list header); POST /api/tickets → router.refresh.
// Layer: frontend
// Related: components/tickets/TicketListPage.tsx, components/tickets/ticketUi.ts
// Tests: tests/api/wf13-polish.test.ts (Subject and Description labelled by for/id)

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { PARENT_TICKET_TYPES, TICKET_PRIORITIES, TICKET_TYPES, button, card, input, label, primaryFill, secondaryFill, ticketTypeWord } from "./ticketUi";

/** `parent`: offer only the parent-facing types (WF-14; the API refuses the rest from parents). */
export default function TicketCreateForm({ parent = false }: { parent?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const id = useId();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to create ticket");
      form.reset();
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create ticket");
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${button} ${primaryFill}`}>
        New ticket
      </button>
    );
  }

  return (
    <form onSubmit={submit} className={`${card} flex flex-col gap-4 p-5`} aria-label="Create ticket">
      <h2 className="text-base font-semibold text-ink dark:text-white">New ticket</h2>
      {/* Explicit for/id (WF-13): the wrapped-label form was not named by every screen reader. */}
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-subject`} className="text-[13px] font-medium text-ink-2 dark:text-gray-200">Subject</label>
        <input id={`${id}-subject`} name="subject" required minLength={5} maxLength={200} className={input} />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-description`} className="text-[13px] font-medium text-ink-2 dark:text-gray-200">Description</label>
        <textarea id={`${id}-description`} name="description" required minLength={10} maxLength={2000} rows={4} className={input} />
      </div>
      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col gap-1 text-[13px] font-medium text-ink-2 dark:text-gray-200">
          Type
          <select name="type" defaultValue="GENERAL" className={input}>
            {(parent ? PARENT_TICKET_TYPES : TICKET_TYPES).map((t) => <option key={t} value={t}>{ticketTypeWord(t, parent)}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[13px] font-medium text-ink-2 dark:text-gray-200">
          Priority
          <select name="priority" defaultValue="MEDIUM" className={input}>
            {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{label(p)}</option>)}
          </select>
        </label>
      </div>
      {error && <p role="alert" className="text-sm text-[#9B2A20] dark:text-red-300">{error}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className={`${button} ${primaryFill}`}>
          {saving ? "Creating…" : "Create ticket"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={`${button} ${secondaryFill}`}>
          Cancel
        </button>
      </div>
    </form>
  );
}

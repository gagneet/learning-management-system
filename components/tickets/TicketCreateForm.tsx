"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TICKET_PRIORITIES, TICKET_TYPES, button, card, input, label } from "./ticketUi";

export default function TicketCreateForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
      <button type="button" onClick={() => setOpen(true)} className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>
        New ticket
      </button>
    );
  }

  return (
    <form onSubmit={submit} className={`${card} p-6 space-y-4`} aria-label="Create ticket">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white">New ticket</h2>
      <label className="flex flex-col gap-1 text-sm text-gray-700 dark:text-gray-300">
        Subject
        <input name="subject" required minLength={5} maxLength={200} className={input} />
      </label>
      <label className="flex flex-col gap-1 text-sm text-gray-700 dark:text-gray-300">
        Description
        <textarea name="description" required minLength={10} maxLength={2000} rows={4} className={input} />
      </label>
      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col gap-1 text-sm text-gray-700 dark:text-gray-300">
          Type
          <select name="type" defaultValue="GENERAL" className={input}>
            {TICKET_TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-gray-700 dark:text-gray-300">
          Priority
          <select name="priority" defaultValue="MEDIUM" className={input}>
            {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{label(p)}</option>)}
          </select>
        </label>
      </div>
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>
          {saving ? "Creating…" : "Create ticket"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={`${button} bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-100`}>
          Cancel
        </button>
      </div>
    </form>
  );
}

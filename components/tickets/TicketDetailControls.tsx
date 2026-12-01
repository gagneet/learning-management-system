"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { TicketPriority, TicketStatus } from "@prisma/client";
import { TICKET_PRIORITIES, TICKET_STATUSES, button, card, input, label } from "./ticketUi";

type Props = {
  ticket: {
    id: string;
    status: TicketStatus;
    priority: TicketPriority;
    assignedToId: string | null;
    resolution: string | null;
  };
  canUpdate: boolean;
  canAssign: boolean;
  canClose: boolean;
  canInternal: boolean;
  assignees: { id: string; name: string; role: string }[];
};

async function send(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
}

export default function TicketDetailControls({ ticket, canUpdate, canAssign, canClose, canInternal, assignees }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const terminal = ticket.status === "RESOLVED" || ticket.status === "CLOSED";

  async function run(action: () => Promise<void>, onDone?: () => void) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onDone?.();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  function saveTicket(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body: Record<string, unknown> = {
      status: f.get("status"),
      priority: f.get("priority"),
      resolution: (f.get("resolution") as string) || null,
    };
    const assignedToId = f.get("assignedToId") as string | null;
    if (canAssign && assignedToId && assignedToId !== ticket.assignedToId) body.assignedToId = assignedToId;
    run(() => send(`/api/tickets/${ticket.id}`, "PUT", body));
  }

  function addComment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    run(
      () => send(`/api/tickets/${ticket.id}/comments`, "POST", { text: f.get("text"), isInternal: f.get("isInternal") === "on" }),
      () => form.reset()
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-900/30 p-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}

      {canUpdate && (
        <form onSubmit={saveTicket} className={`${card} p-6 space-y-3`} aria-label="Update ticket">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Manage</h2>
          <label className="flex flex-col gap-1 text-sm text-gray-700 dark:text-gray-300">
            Status
            <select name="status" defaultValue={ticket.status} className={input}>
              {TICKET_STATUSES.filter((s) => s !== "CLOSED" || canClose || ticket.status === "CLOSED").map((s) => (
                <option key={s} value={s}>{label(s)}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm text-gray-700 dark:text-gray-300">
            Priority
            <select name="priority" defaultValue={ticket.priority} className={input}>
              {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{label(p)}</option>)}
            </select>
          </label>
          {canAssign && (
            <label className="flex flex-col gap-1 text-sm text-gray-700 dark:text-gray-300">
              Assignee
              <select name="assignedToId" defaultValue={ticket.assignedToId ?? ""} className={input}>
                <option value="" disabled>Select a staff member</option>
                {assignees.map((a) => (
                  <option key={a.id} value={a.id}>{a.name} ({label(a.role)})</option>
                ))}
              </select>
            </label>
          )}
          <label className="flex flex-col gap-1 text-sm text-gray-700 dark:text-gray-300">
            Resolution
            <textarea name="resolution" rows={3} defaultValue={ticket.resolution ?? ""} className={input} />
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>Save</button>
            {!terminal && ticket.status !== "ESCALATED" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => send(`/api/tickets/${ticket.id}/escalate`, "POST"))}
                className={`${button} bg-red-600 text-white hover:bg-red-700`}
              >
                Escalate
              </button>
            )}
          </div>
        </form>
      )}

      <form onSubmit={addComment} className={`${card} p-6 space-y-3`} aria-label="Add comment">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Add comment</h2>
        <label className="sr-only" htmlFor="ticket-comment">Comment</label>
        <textarea id="ticket-comment" name="text" required rows={3} className={`${input} w-full`} />
        {canInternal && (
          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input type="checkbox" name="isInternal" /> Internal note (staff only)
          </label>
        )}
        <button type="submit" disabled={busy} className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>Post comment</button>
      </form>
    </div>
  );
}

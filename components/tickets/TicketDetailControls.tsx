"use client";
// @featuretrace:tickets — Manage (status, priority, assignee, resolution, escalate) and add-comment forms on the ticket detail.
// Layer: frontend
// Related: components/tickets/TicketDetailPage.tsx, components/tickets/ticketUi.ts

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { TicketPriority, TicketStatus } from "@prisma/client";
import { TICKET_PRIORITIES, TICKET_STATUSES, button, card, input, label, primaryFill, dangerFill } from "./ticketUi";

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
    <div className="flex flex-col gap-5">
      {error && (
        <p role="alert" className="rounded-xl border border-[#F4C7C2] bg-[#FDECEA] px-4 py-3 text-sm text-[#9B2A20] dark:border-red-800 dark:bg-red-950/40 dark:text-red-100">
          {error}
        </p>
      )}

      {canUpdate && (
        <form onSubmit={saveTicket} className={`${card} flex flex-col gap-3 p-5`} aria-label="Update ticket">
          <h2 className="text-base font-semibold text-ink dark:text-white">Manage</h2>
          <label className="flex flex-col gap-1 text-[13px] font-medium text-ink-2 dark:text-gray-200">
            Status
            <select name="status" defaultValue={ticket.status} className={input}>
              {TICKET_STATUSES.filter((s) => s !== "CLOSED" || canClose || ticket.status === "CLOSED").map((s) => (
                <option key={s} value={s}>{label(s)}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-medium text-ink-2 dark:text-gray-200">
            Priority
            <select name="priority" defaultValue={ticket.priority} className={input}>
              {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{label(p)}</option>)}
            </select>
          </label>
          {canAssign && (
            <label className="flex flex-col gap-1 text-[13px] font-medium text-ink-2 dark:text-gray-200">
              Assignee
              <select name="assignedToId" defaultValue={ticket.assignedToId ?? ""} className={input}>
                <option value="" disabled>Select a staff member</option>
                {assignees.map((a) => (
                  <option key={a.id} value={a.id}>{a.name} ({label(a.role)})</option>
                ))}
              </select>
            </label>
          )}
          <label className="flex flex-col gap-1 text-[13px] font-medium text-ink-2 dark:text-gray-200">
            Resolution
            <textarea name="resolution" rows={3} defaultValue={ticket.resolution ?? ""} className={input} />
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className={`${button} ${primaryFill}`}>Save</button>
            {!terminal && ticket.status !== "ESCALATED" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => send(`/api/tickets/${ticket.id}/escalate`, "POST"))}
                className={`${button} ${dangerFill}`}
              >
                Escalate
              </button>
            )}
          </div>
        </form>
      )}

      <form onSubmit={addComment} className={`${card} flex flex-col gap-3 p-5`} aria-label="Add comment">
        <h2 className="text-base font-semibold text-ink dark:text-white">Add comment</h2>
        <label className="sr-only" htmlFor="ticket-comment">Comment</label>
        <textarea id="ticket-comment" name="text" required rows={3} className={`${input} w-full`} />
        {canInternal && (
          <label className="flex min-h-11 items-center gap-2 text-sm text-ink-2 dark:text-gray-200">
            <input type="checkbox" name="isInternal" /> Internal note (staff only)
          </label>
        )}
        <button type="submit" disabled={busy} className={`${button} ${primaryFill}`}>Post comment</button>
      </form>
    </div>
  );
}

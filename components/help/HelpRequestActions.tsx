"use client";
// @featuretrace:help-request — One-tap steps for a help request (staff: On my way / Helping now / Helped + reply; student: Cancel).
// Layer: frontend
// Data flow: buttons from helpActions() → PATCH /api/academic/help-requests/[id] → router.refresh (centre-scoped)
// Related: lib/help-requests.ts, components/help/HelpRequestDetailPage.tsx, components/tutoring/TutorConsole.tsx
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { HelpRequestStatus } from "@prisma/client";
import { HELP_ACTION_LABEL, HELP_STATUS_LABEL, MAX_HELP_REPLY } from "@/lib/help-requests";
import { FormMessage } from "@/components/ui/Banner";
import { ConfirmButton } from "@/components/ui/ConfirmButton";

const STEP_CLS: Partial<Record<HelpRequestStatus, string>> = {
  ACKNOWLEDGED: "bg-purple-700 hover:bg-purple-800 text-white",
  IN_PROGRESS: "bg-amber-600 hover:bg-amber-700 text-white",
  RESOLVED: "bg-green-700 hover:bg-green-800 text-white",
  CANCELLED: "bg-gray-700 hover:bg-gray-800 text-white",
};
const btn = "inline-flex min-h-12 items-center justify-center rounded-lg px-4 py-2 font-semibold focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400 disabled:opacity-50";

interface Props {
  id: string;
  actions: HelpRequestStatus[];
  canReply: boolean;
  /** Prefix for the reply field id, so two copies can share a page. */
  idPrefix?: string;
}

export default function HelpRequestActions({ id, actions, canReply, idPrefix = "help" }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [reply, setReply] = useState("");

  async function patch(body: { status?: HelpRequestStatus; responseText?: string }, ok: string): Promise<boolean> {
    setBusy(true);
    setError("");
    setDone("");
    const res = await fetch(`/api/academic/help-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setError(((await res?.json().catch(() => ({}))) as { error?: string } | undefined)?.error ?? "That didn't work. Try again.");
      return false;
    }
    setDone(ok);
    router.refresh();
    return true;
  }

  function step(s: HelpRequestStatus): void {
    void patch({ status: s }, HELP_STATUS_LABEL[s]);
  }

  async function send(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (reply.trim() && (await patch({ responseText: reply.trim() }, "Reply sent"))) setReply("");
  }

  return (
    <div className="space-y-3">
      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {actions.map((s) =>
            s === "CANCELLED" ? (
              <ConfirmButton
                key={s}
                question="Cancel this help request? You can't undo this."
                confirmLabel="Yes, cancel it"
                cancelLabel="Keep it"
                onConfirm={() => step(s)}
                disabled={busy}
                className={`${btn} ${STEP_CLS[s] ?? ""}`}
              >
                {HELP_ACTION_LABEL[s]}
              </ConfirmButton>
            ) : (
              <button key={s} type="button" disabled={busy} onClick={() => step(s)} className={`${btn} ${STEP_CLS[s] ?? ""}`}>
                {HELP_ACTION_LABEL[s]}
              </button>
            ),
          )}
        </div>
      )}
      {canReply && (
        <form onSubmit={send} className="space-y-2">
          <label htmlFor={`${idPrefix}-reply`} className="block text-sm font-medium text-gray-700 dark:text-gray-200">
            Reply to the student
          </label>
          <textarea
            id={`${idPrefix}-reply`}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            maxLength={MAX_HELP_REPLY}
            rows={2}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
          />
          <button type="submit" disabled={busy || !reply.trim()} className={`${btn} bg-blue-700 text-white hover:bg-blue-800`}>
            Send reply
          </button>
        </form>
      )}
      {/* Always mounted, so the done words are announced when they arrive. */}
      <p role="status" className="text-sm font-medium text-notice-success-ink dark:text-green-300">{done}</p>
      <FormMessage>{error}</FormMessage>
    </div>
  );
}

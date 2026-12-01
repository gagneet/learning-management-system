"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { button, input } from "@/components/tickets/ticketUi";

export default function ApprovalActions({ id, canApprove, canReject }: { id: string; canApprove: boolean; canReject: boolean }) {
  const router = useRouter();
  const [comments, setComments] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decide(decision: "approve" | "reject") {
    if (decision === "reject" && !comments.trim()) {
      setError("A reason is required to reject.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/governance/approvals/${id}/${decision}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comments: comments.trim() || undefined }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Failed to ${decision}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${decision}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <label className="flex flex-col gap-1 text-sm text-gray-700 dark:text-gray-300">
        Comment {canReject && "(required to reject)"}
        <textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={2} className={input} />
      </label>
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex gap-3">
        {canApprove && (
          <button type="button" disabled={busy} onClick={() => decide("approve")} className={`${button} bg-green-600 text-white hover:bg-green-700`}>
            Approve
          </button>
        )}
        {canReject && (
          <button type="button" disabled={busy} onClick={() => decide("reject")} className={`${button} bg-red-600 text-white hover:bg-red-700`}>
            Reject
          </button>
        )}
      </div>
    </div>
  );
}

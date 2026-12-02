"use client";
// @featuretrace:governance — Approve / reject one request (a reason is required to reject); POST → router.refresh.
// Layer: frontend
// Related: app/dashboard/supervisor/governance/approvals/page.tsx

import { useState } from "react";
import { useRouter } from "next/navigation";
import { button, dangerFill, input, primaryFill } from "@/components/tickets/ticketUi";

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
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-[13px] font-medium text-ink-2 dark:text-gray-200">
        Comment {canReject && "(required to reject)"}
        <textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={3} className={input} />
      </label>
      {error && <p role="alert" className="text-sm text-[#9B2A20] dark:text-red-300">{error}</p>}
      <div className="flex flex-wrap gap-3">
        {canApprove && (
          <button type="button" disabled={busy} onClick={() => decide("approve")} className={`${button} ${primaryFill}`}>
            Approve
          </button>
        )}
        {canReject && (
          <button type="button" disabled={busy} onClick={() => decide("reject")} className={`${button} ${dangerFill}`}>
            Reject
          </button>
        )}
      </div>
    </div>
  );
}

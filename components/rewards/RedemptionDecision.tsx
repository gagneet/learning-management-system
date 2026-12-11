"use client";
// @featuretrace:reward-redemptions — AUD-ui-2: Hand out (confirm in place) or Turn down (reason) one prize request.
// Layer: frontend
// Data flow: Rewards to hand out → PATCH /api/v1/award-redemptions/[id] → router.refresh (centre-scoped)
// Related: app/api/v1/award-redemptions/[id]/route.ts
//          app/dashboard/supervisor/rewards/page.tsx
// Tests: tests/api/award-redemptions.test.ts
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { FormMessage } from "@/components/ui/Banner";

const BTN =
  "inline-flex min-h-9 items-center justify-center rounded-[10px] px-3 text-[13px] font-semibold focus:outline-none focus-visible:ring-[3px] focus-visible:ring-role-tutor/40 disabled:opacity-50 [@media(pointer:coarse)]:min-h-11";
const PRIMARY = `${BTN} bg-role-tutor text-white hover:bg-[#2A58A6]`;
const QUIET = `${BTN} border border-line-hover bg-white text-ink hover:bg-subtle dark:border-gray-600 dark:bg-gray-900 dark:text-white`;

export default function RedemptionDecision({ id, studentName, awardName, points, reasonMax }: {
  id: string; studentName: string; awardName: string; points: number; reasonMax: number;
}) {
  const router = useRouter();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decide(status: "FULFILLED" | "REJECTED"): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/award-redemptions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(status === "REJECTED" ? { status, notes: reason } : { status }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.ok) router.refresh();
      else setError(json.error ?? "That didn't work. Try again.");
    } catch {
      setError("No connection. Check the network and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (rejecting) {
    return (
      <div className="flex w-full flex-col gap-2">
        <label htmlFor={`reason-${id}`} className="text-[13px] font-medium text-ink dark:text-white">
          Why? {studentName} and their parent will see this.
        </label>
        <textarea
          id={`reason-${id}`}
          value={reason}
          maxLength={reasonMax}
          rows={2}
          onChange={(e) => setReason(e.target.value)}
          className="rounded-[10px] border border-line-hover px-3 py-2 text-sm text-ink dark:border-gray-600 dark:bg-gray-900 dark:text-white"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={busy || !reason.trim()} onClick={() => decide("REJECTED")} className={PRIMARY}>
            Turn down and give back {points} points
          </button>
          <button type="button" disabled={busy} onClick={() => setRejecting(false)} className={QUIET}>
            Cancel
          </button>
          <FormMessage>{error}</FormMessage>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ConfirmButton
        question={`Hand "${awardName}" to ${studentName}?`}
        confirmLabel="Yes, handed out"
        onConfirm={() => decide("FULFILLED")}
        disabled={busy}
        className={PRIMARY}
      >
        Hand out
      </ConfirmButton>
      <button type="button" disabled={busy} onClick={() => setRejecting(true)} className={QUIET}>
        Turn down
      </button>
      <FormMessage>{error}</FormMessage>
    </div>
  );
}

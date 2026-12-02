"use client";
// @featuretrace:student-pages — The student's own catch-up steps: Start working / I've finished it (OVERDUE is set by the nightly job).
// Layer: frontend
// Data flow: allowedCatchUpMoves(status, student) → PATCH /api/catchups/[id] → router.refresh
// Related: components/catchups/transitions.ts, app/dashboard/student/catchups/[id]/page.tsx
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Play } from "lucide-react";
import type { CatchUpStatus } from "@prisma/client";
import { allowedCatchUpMoves } from "@/components/catchups/transitions";

export default function StudentCatchUpActions({ id, status }: { id: string; status: CatchUpStatus }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const moves = allowedCatchUpMoves(status, false);

  async function move(to: CatchUpStatus): Promise<void> {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/catchups/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: to }) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setError(((await res?.json().catch(() => ({}))) as { error?: string } | undefined)?.error ?? "That didn't save. Try again.");
      return;
    }
    router.refresh();
  }

  if (moves.length === 0) return null;
  return (
    <div className="flex flex-col gap-2.5">
      {moves.includes("COMPLETED") && (
        <button
          type="button"
          data-primary
          disabled={busy}
          onClick={() => void move("COMPLETED")}
          className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] bg-role-student px-5 text-base font-semibold text-white hover:bg-[#0B6A73] disabled:opacity-60"
        >
          <Check className="h-5 w-5" aria-hidden="true" />
          I&apos;ve finished it
        </button>
      )}
      {moves.includes("IN_PROGRESS") && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void move("IN_PROGRESS")}
          className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] border-2 border-[#E2E8E6] bg-white px-5 text-base font-semibold text-ink hover:border-[#D9D4CA] disabled:opacity-60 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
        >
          <Play className="h-5 w-5" aria-hidden="true" />
          Start working
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-[#9B2A20] dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

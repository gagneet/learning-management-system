"use client";
// @featuretrace:student-awards — "Choose" on the prize shelf: redeems through POST /api/v1/awards/[id]/redeem, then reloads the shelf.
// Layer: frontend
// Data flow: click → POST /api/v1/awards/[id]/redeem (server checks balance, stock, centre, prize-shop switch) → reload
// Related: components/student-awards/AwardsView.tsx
//          app/api/v1/awards/[id]/redeem/route.ts
import { useState } from "react";

export default function ChoosePrizeButton({ awardId, name }: { awardId: string; name: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choose = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/awards/${awardId}/redeem`, { method: "POST" });
      if (!res.ok) {
        const data: unknown = await res.json().catch(() => null);
        const msg = data && typeof data === "object" && "error" in data && typeof data.error === "string" ? data.error : "That didn't work. Please try again.";
        setError(msg);
        return;
      }
      window.location.reload();
    } catch {
      setError("No connection. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={choose}
        disabled={busy}
        className="h-10 rounded-[10px] bg-role-student px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#0B6A73] disabled:opacity-70 [@media(pointer:coarse)]:h-11"
      >
        {busy ? "Choosing…" : "Choose"}
        <span className="sr-only"> {name}</span>
      </button>
      {error && (
        <span role="alert" className="text-xs text-need-help dark:text-red-300">
          {error}
        </span>
      )}
    </span>
  );
}

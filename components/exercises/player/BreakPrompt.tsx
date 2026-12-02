"use client";
// @featuretrace:exercise-item-check — A calm, dismissible stretch-break prompt after ~20 minutes in the player (client timer).
// Layer: frontend
// Data flow: ExercisePlayer / LessonDetailClient → BreakPrompt (setTimeout; no motion, nothing saved)
// Related: components/exercises/ExercisePlayer.tsx
import { useEffect, useState } from "react";
import { Coffee, X } from "lucide-react";

export const BREAK_AFTER_MS = 20 * 60_000;

export function BreakPrompt({ afterMs = BREAK_AFTER_MS }: { afterMs?: number }) {
  const [state, setState] = useState<"waiting" | "shown" | "dismissed">("waiting");
  useEffect(() => {
    const t = window.setTimeout(() => setState((s) => (s === "waiting" ? "shown" : s)), afterMs);
    return () => window.clearTimeout(t);
  }, [afterMs]);
  if (state !== "shown") return null;
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-card-student border border-[#F5DDB8] bg-[#FFF6E8] py-3 pl-[22px] pr-2 text-sm text-[#7A3F0B] dark:border-amber-800 dark:bg-amber-900/30 dark:text-amber-200"
    >
      <Coffee aria-hidden className="h-5 w-5 flex-none" />
      <span className="flex-1">{Math.round(afterMs / 60_000)} minutes of focus. A stretch break is a good idea after this question.</span>
      <button
        type="button"
        onClick={() => setState("dismissed")}
        aria-label="Dismiss break reminder"
        className="flex h-11 w-11 flex-none items-center justify-center rounded-xl hover:bg-[#F5DDB8]/60 dark:hover:bg-amber-800/40"
      >
        <X aria-hidden className="h-5 w-5" />
      </button>
    </div>
  );
}

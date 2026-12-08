// @featuretrace:ui-primitives — Need state as colour plus word (Needs help, Idle, Stuck, Waiting for you, On track, Not here yet, Done).
// Layer: frontend
// Related: lib/design/tokens.ts (NEED_STATES), lib/tutoring/console.ts (NEED_LABEL)
// Tests: tests/api/ui-primitives.test.ts
import { NEED_STATES, type NeedStateId } from "@/lib/design/tokens";

/**
 * Chip fills / tint text one step darker than the state colour where it would fall under 4.5:1 with 11 px text
 * (idle orange, stuck gold and done grey are fine for bars and borders, not for small text).
 */
const SOLID_FILL: Record<NeedStateId, string> = { help: "#C2362B", idle: "#A8521A", stuck: "#8A6408", waiting: "#1E4A94", on_track: "#2E7D4F", away: "#5E4C78", done: "#5F6673" };
const TINT_INK: Record<NeedStateId, string> = { help: "#C2362B", idle: "#A8521A", stuck: "#6B4E05", waiting: "#1E4A94", on_track: "#276B43", away: "#4E3F66", done: "#4A5260" };

/** Solid chip (white text) or tinted chip (state colour text). */
export function NeedChip({ state, variant = "solid", className = "" }: { state: NeedStateId; variant?: "solid" | "tint"; className?: string }) {
  const s = NEED_STATES[state];
  const style = variant === "solid" ? { background: SOLID_FILL[state], color: "#FFFFFF" } : { background: s.tint, color: TINT_INK[state] };
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${className}`} style={style}>
      {s.label}
    </span>
  );
}

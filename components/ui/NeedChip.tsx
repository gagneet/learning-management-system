// @featuretrace:ui-primitives — Need state as colour plus word (Needs help, Idle, Stuck, On track, Done).
// Layer: frontend
// Related: lib/design/tokens.ts (NEED_STATES), lib/tutoring/console.ts (NEED_LABEL)
// Tests: tests/api/ui-primitives.test.ts
import { NEED_STATES, type NeedStateId } from "@/lib/design/tokens";

/** Solid chip (white text) or tinted chip (state colour text). Stuck uses a darker gold for text contrast. */
export function NeedChip({ state, variant = "solid", className = "" }: { state: NeedStateId; variant?: "solid" | "tint"; className?: string }) {
  const s = NEED_STATES[state];
  const style = variant === "solid" ? { background: s.solid, color: "#fff" } : { background: s.tint, color: state === "stuck" ? "#6B4E05" : s.solid };
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${className}`} style={style}>
      {s.label}
    </span>
  );
}

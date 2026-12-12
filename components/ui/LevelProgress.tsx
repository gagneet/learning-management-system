// @featuretrace:ui-primitives — Progress through a level's lessons: segmented bar (9+), stepping-stone path (5–8).
// Layer: frontend
// Tests: tests/api/ui-primitives.test.ts
// Review 3 (M-9): lessons to come take a dark-theme colour (they were a fixed light grey, brighter than lessons done).
// AUD-wcag-7 (wcag Low 2): the path's meter sits on a wrapper; a role on the <ol> orphaned its <li>s.
import { Check, Star } from "lucide-react";

export function LevelProgress({
  done, total, label, variant = "bar", color = "#0E7C86", onDark = false,
}: {
  /** Lessons mastered. */
  done: number;
  total: number;
  /** Names the meter ("Numeracy level 7"). */
  label: string;
  variant?: "bar" | "path";
  color?: string;
  /** Bar on a solid coloured card: light segments. */
  onDark?: boolean;
}) {
  const n = Math.max(0, Math.floor(total));
  const d = Math.max(0, Math.min(n, Math.floor(done)));
  const meter = { role: "meter" as const, "aria-label": label, "aria-valuemin": 0, "aria-valuemax": n, "aria-valuenow": d, "aria-valuetext": `${d} of ${n} lessons` };

  if (variant === "path") {
    return (
      <div {...meter}>
      <ol aria-hidden="true" className="flex flex-wrap items-center gap-3">
        {Array.from({ length: n }, (_, i) => {
          const state = i < d ? "done" : i === d ? "current" : "todo";
          return (
            <li
              key={i}
              data-seg={state}
              className={`flex items-center justify-center rounded-full ${
                state === "current" ? "h-[72px] w-[72px] border-4 border-owl bg-white text-owl shadow-[0_0_0_6px_#FDE3C6] dark:bg-gray-800 dark:shadow-[0_0_0_6px_rgba(242,140,40,.25)]" : "h-12 w-12"
              } ${state === "done" ? "bg-role-student text-white" : state === "todo" ? "border-2 border-dashed border-[#E3D7BE] bg-white text-[#9A8F7A] dark:border-gray-600 dark:bg-gray-800 dark:text-gray-400" : ""}`}
            >
              {state === "done" ? <Check className="h-6 w-6" aria-hidden="true" /> : state === "current" ? <Star className="h-8 w-8" aria-hidden="true" /> : <span className="text-sm font-semibold" aria-hidden="true">{i + 1}</span>}
            </li>
          );
        })}
      </ol>
      </div>
    );
  }

  return (
    <div {...meter} className="flex gap-1">
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          data-seg={i < d ? "done" : "todo"}
          className={`h-2 flex-1 rounded-full ${i < d || onDark ? "" : "bg-[#E3E1DC] dark:bg-gray-600"}`}
          style={i < d ? { background: onDark ? "#FFFFFF" : color } : onDark ? { background: "rgba(255,255,255,.3)" } : undefined}
        />
      ))}
    </div>
  );
}

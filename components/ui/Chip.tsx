// @featuretrace:ui-primitives — Small pill chips: subject (Maths/English/Reading/Writing tints) and a neutral/tinted generic chip.
// Layer: frontend
// Related: lib/design/tokens.ts (SUBJECT_CHIPS)
// Tests: tests/api/ui-primitives.test.ts
import type { ReactNode } from "react";
import { SUBJECT_CHIPS } from "@/lib/design/tokens";

const BASE = "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold";

/** Known subjects get their tint (matched on the first word, case-insensitive); others are neutral. */
export function SubjectChip({ subject, className = "" }: { subject: string; className?: string }) {
  const key = Object.keys(SUBJECT_CHIPS).find((k) => subject.toLowerCase().startsWith(k.toLowerCase()) || (k === "Maths" && /^math|numeracy/i.test(subject)));
  const t = key ? SUBJECT_CHIPS[key] : { bg: "#F3F1EC", ink: "#4A5260" };
  return (
    <span className={`${BASE} ${className}`} style={{ background: t.bg, color: t.ink }}>
      {subject}
    </span>
  );
}

export function Chip({ children, bg = "#F3F1EC", ink = "#4A5260", className = "" }: { children: ReactNode; bg?: string; ink?: string; className?: string }) {
  return (
    <span className={`${BASE} ${className}`} style={{ background: bg, color: ink }}>
      {children}
    </span>
  );
}

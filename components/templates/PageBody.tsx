// @featuretrace:page-templates — Page frame for every redesigned page: one <main id="main-content"> with the audience's padding and width.
// Layer: frontend
// Related: components/templates/*.tsx
//          design_handoff_aetherlearn/designs/Design Guidelines & Page Plan.dc.html §3 (templates A–H)
// Tests: tests/api/page-templates.test.ts
import type { ReactNode } from "react";

const PAD = {
  /** Staff: 28 top / 32 sides. */
  staff: "px-4 pb-10 pt-7 sm:px-8",
  /** Students 9+ and parents: 32 / 40. */
  student: "px-4 pb-12 pt-8 sm:px-10",
  /** Ages 5–8: 36 / 48. */
  young: "px-5 pb-12 pt-9 sm:px-12",
} as const;

const WIDTH = { full: "", wide: "mx-auto w-full max-w-[1176px]", form: "mx-auto w-full max-w-[640px]", doc: "mx-auto w-full max-w-[880px]" } as const;

export function PageBody({
  children, audience = "staff", width = "wide", className = "", gap = "gap-6",
}: {
  children: ReactNode;
  audience?: keyof typeof PAD;
  /** wide 1176 px (default) · form 640 px (template F) · doc 880 px (template H) · full. */
  width?: keyof typeof WIDTH;
  className?: string;
  gap?: string;
}) {
  return (
    <main id="main-content" className={`flex-1 scroll-mt-20 ${PAD[audience]} ${className}`}>
      <div className={`flex flex-col ${gap} ${WIDTH[width]}`}>{children}</div>
    </main>
  );
}

// @featuretrace:ui-primitives — Inline banner: warning (amber), info (blue), danger (red), success (green). Icon + words, never colour alone.
// Layer: frontend
// Related: components/tutoring/GroupSizeWarning.tsx
// Tests: tests/api/ui-primitives.test.ts
import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from "lucide-react";

export type BannerTone = "warning" | "info" | "danger" | "success";

const TONES: Record<BannerTone, { box: string; Icon: typeof Info }> = {
  warning: { box: "border-[#EBD9A4] bg-[#FCF5DD] text-[#6B4E05] dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100", Icon: AlertTriangle },
  info: { box: "border-[#C9D8F0] bg-[#EAF0FA] text-[#1E4A94] dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100", Icon: Info },
  danger: { box: "border-[#F4C7C2] bg-[#FDECEA] text-[#9B2A20] dark:border-red-800 dark:bg-red-950/40 dark:text-red-100", Icon: OctagonAlert },
  success: { box: "border-[#CFE6D8] bg-[#E9F5EE] text-[#1F5C39] dark:border-green-800 dark:bg-green-950/40 dark:text-green-100", Icon: CheckCircle2 },
};

export function Banner({
  tone = "info", title, children, action, className = "", testId,
}: {
  tone?: BannerTone;
  title?: ReactNode;
  children?: ReactNode;
  /** One link or button, at the end ("Request co-tutor", "Reassign"). */
  action?: ReactNode;
  className?: string;
  testId?: string;
}) {
  const { box, Icon } = TONES[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      data-testid={testId}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${box} ${className}`}
    >
      <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <strong className="font-semibold">{title} </strong>}
        {children}
      </div>
      {action && <div className="shrink-0 font-semibold underline underline-offset-4">{action}</div>}
    </div>
  );
}

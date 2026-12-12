// @featuretrace:notifications — Banner (page or record state) and FormMessage (the result of the action just taken), both from NOTICE_TONES.
// Layer: frontend
// Data flow: lib/design/tokens.ts NOTICE_TONES → tailwind `notice-*` → Banner / FormMessage (global)
// Related: components/tutoring/GroupSizeWarning.tsx
//          components/templates/SaveStatus.tsx
//          tasks/notifications/README.md (which one for which situation)
// Tests: tests/api/ui-primitives.test.ts
//        tests/api/notice-tones.test.ts
//        tests/api/wcag-media-motion.test.ts (done message stays mounted)
import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from "lucide-react";

export type BannerTone = "warning" | "info" | "danger" | "success";

const TONES: Record<BannerTone, { box: string; Icon: typeof Info }> = {
  warning: { box: "border-notice-warning-line bg-notice-warning-tint text-notice-warning-ink dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100", Icon: AlertTriangle },
  info: { box: "border-notice-info-line bg-notice-info-tint text-notice-info-ink dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100", Icon: Info },
  danger: { box: "border-notice-danger-line bg-notice-danger-tint text-notice-danger-ink dark:border-red-800 dark:bg-red-950/40 dark:text-red-100", Icon: OctagonAlert },
  success: { box: "border-notice-success-line bg-notice-success-tint text-notice-success-ink dark:border-green-800 dark:bg-green-950/40 dark:text-green-100", Icon: CheckCircle2 },
};

/** Inline banner: warning (amber), info (blue), danger (red), success (green). Icon + words, never colour alone. */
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

const SIZE = { sm: "text-sm", xs: "text-xs", inherit: "" } as const;

/**
 * One line next to the button that caused it: an error ("Couldn't save. Try again.", role="alert") or a done message
 * ("Saved.", role="status"). An empty error renders nothing, so `<FormMessage>{error}</FormMessage>` needs no condition.
 * An empty done message keeps its role="status" node mounted (zero-size, out of the layout), so screen readers announce
 * the text when it arrives (AUD-wcag-6, WCAG 4.1.3): render it always, with the message as its child, never behind `&&`.
 */
export function FormMessage({
  tone = "error", as: Tag = "p", size = "sm", className = "", children,
}: {
  tone?: "error" | "done";
  as?: "p" | "span";
  /** "inherit" takes the size of the surrounding text (a save bar, a toolbar). */
  size?: "sm" | "xs" | "inherit";
  className?: string;
  children?: ReactNode;
}) {
  const empty = children === null || children === undefined || children === "" || children === false || children === 0;
  if (empty) return tone === "done" ? <Tag role="status" className="absolute h-0 w-0 overflow-hidden" /> : null;
  const colour = tone === "error" ? "text-notice-danger-ink dark:text-red-300" : "text-notice-success-ink dark:text-green-300";
  return (
    <Tag role={tone === "error" ? "alert" : "status"} className={`${SIZE[size]} ${colour} ${className}`.trim()}>
      {children}
    </Tag>
  );
}

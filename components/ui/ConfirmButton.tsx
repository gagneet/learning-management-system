"use client";
// @featuretrace:notifications — ConfirmButton: a one-way action asks "Are you sure?" in place (NOT-4), never window.confirm.
// Layer: frontend
// Data flow: first press → question + "Yes, …" / "Keep" (warning tone from NOTICE_TONES) → onConfirm (global)
// Related: components/ui/Banner.tsx
//          tasks/notifications/README.md (which one for which situation)
// Tests: tests/api/confirm-button.test.ts
import { useEffect, useRef, useState, type ReactNode } from "react";

export type ConfirmEvent = "press" | "confirm" | "cancel";

/** The whole rule: press opens, Yes fires once and closes, Keep/Escape close. Nothing fires while closed. */
export function confirmStep(open: boolean, event: ConfirmEvent): { open: boolean; fire: boolean } {
  if (!open) return { open: event === "press", fire: false };
  return { open: false, fire: event === "confirm" };
}

const base = "inline-flex min-h-9 items-center justify-center rounded-[10px] px-3 text-[13px] font-semibold disabled:opacity-60 [@media(pointer:coarse)]:min-h-11 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400";

/**
 * Two-step button for a destructive or one-way action. The question names the thing and, if it can't be undone, says so
 * ("Remove Sam from this class?"). Focus moves to "Keep" when the question opens and back to the button when it closes.
 */
export function ConfirmButton({
  children, question, confirmLabel, cancelLabel = "Keep", onConfirm, disabled, title, className = "",
}: {
  /** The button's label ("Remove", "Archive"). */
  children: ReactNode;
  question: ReactNode;
  /** "Yes, remove". */
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  disabled?: boolean;
  title?: string;
  /** Classes for the first button, so it keeps the look of the buttons around it. */
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (open) keep.current?.focus();
    else if (returnFocus.current) {
      returnFocus.current = false;
      trigger.current?.focus();
    }
  }, [open]);

  function on(event: ConfirmEvent) {
    const next = confirmStep(open, event);
    if (open && !next.open) returnFocus.current = true;
    setOpen(next.open);
    if (next.fire) onConfirm();
  }

  if (!open) {
    return (
      <button ref={trigger} type="button" disabled={disabled} title={title} onClick={() => on("press")} className={className}>
        {children}
      </button>
    );
  }
  return (
    <span
      role="group"
      aria-label="Confirm"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          on("cancel");
        }
      }}
      className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-notice-warning-line bg-notice-warning-tint px-3 py-2 text-sm text-notice-warning-ink dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
    >
      <span role="status">{question}</span>
      <button type="button" onClick={() => on("confirm")} className={`${base} bg-notice-danger-ink text-white hover:brightness-110 dark:bg-red-700`}>
        {confirmLabel}
      </button>
      <button ref={keep} type="button" onClick={() => on("cancel")} className={`${base} border border-line-hover bg-white text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white`}>
        {cancelLabel}
      </button>
    </span>
  );
}

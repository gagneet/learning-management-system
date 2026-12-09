"use client";
// @featuretrace:parent-absence — "Absent or late?" (WF-14c; was "Report absence"): a small confirm dialog (optional reason) → POST /api/v1/absences → "Absence reported".
// WF-14b: the same dialog says Absent, Late (optional minutes) or Joining online (hybrid sessions with a link only).
// Accessible: role=dialog + aria-modal, focus moves in and is kept inside, Escape or Cancel closes and focus returns to the button.
// Layer: frontend
// Data flow: Next session card (ParentDashboardView) / Sessions page rows → this → POST /api/v1/absences → router.refresh() (centre-scoped)
// Related: app/api/v1/absences/route.ts
//          lib/absences.ts
//          app/dashboard/parent/ParentDashboardView.tsx
//          app/dashboard/parent/sessions/ParentSessionsView.tsx
// Tests: tests/api/parent-dashboard-view.test.ts, tests/api/parent-sessions.test.ts, tests/new-screens.spec.ts (dialog focus/Escape)
import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { CalendarX, Check } from "lucide-react";
import { ABSENCE_REASON_MAX, LATE_MINUTES_MAX, LATE_MINUTES_MIN, type AbsenceKind } from "@/lib/absences";
import { inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates/FormPage";

const TRIGGER = {
  /** White button on the indigo Next session card (design: 40 px, #4E43B8 text). */
  onRole: "inline-flex h-10 items-center rounded-[10px] bg-white px-3.5 text-[13px] font-semibold text-[#4E43B8] hover:bg-[#F4F2FD] [@media(pointer:coarse)]:h-11",
  /** Quiet outline button in a list row. */
  row: "inline-flex h-9 items-center rounded-[10px] border border-line-hover bg-white px-3 text-[13px] font-medium text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white [@media(pointer:coarse)]:h-11",
} as const;
const DONE = {
  onRole: "inline-flex items-center gap-1.5 text-[13px] font-semibold text-white",
  row: "inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-2 dark:text-gray-300",
} as const;

export interface ReportAbsenceProps {
  sessionId: string;
  studentId: string;
  /** "Aarav" — used in the dialog's question. */
  childName: string;
  /** "Mon 7 Dec · 4:00 PM · Maths & Reading". */
  sessionLabel: string;
  /** Already ABSENT/EXCUSED for this session. */
  reported: boolean;
  /** WF-14b: "Late ~15 min" / "Joining online" already said for it. */
  notice?: string | null;
  /** WF-14b: offer "Joining online" (a hybrid session with an online link). */
  online?: boolean;
  /** R2-10: why "Joining online" is not offered (a hybrid session without a link). */
  onlineNote?: string | null;
  variant?: keyof typeof TRIGGER;
}

export function AbsenceReported({ variant = "row", notice }: { variant?: keyof typeof DONE; notice?: string | null }) {
  return (
    <span role="status" className={DONE[variant]}>
      <Check className="h-4 w-4" aria-hidden="true" />
      {notice ? `${notice} reported` : "Absence reported"}
    </span>
  );
}

const KIND_LABEL: Record<AbsenceKind, string> = { ABSENT: "Absent", LATE: "Will be late", ONLINE: "Joining online instead of in the room" };

export default function ReportAbsenceButton({ sessionId, studentId, childName, sessionLabel, reported, notice = null, online = false, onlineNote = null, variant = "row" }: ReportAbsenceProps) {
  const router = useRouter();
  // R2-10: what was reported comes from the server (props), never a local copy that "Take back" could leave stale.
  // Between the POST and the refreshed props the row says "Saving…".
  const [refreshing, startRefresh] = useTransition();
  const [kind, setKind] = useState<AbsenceKind>("ABSENT");
  const [minutes, setMinutes] = useState("");
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);

  const close = () => {
    if (busy) return;
    setOpen(false);
    setError(null);
    // The trigger is still mounted (not reported yet): give focus back to it.
    requestAnimationFrame(() => trigger.current?.focus());
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== "Tab" || !dialog.current) return;
    // Keep focus inside the dialog.
    const items = dialog.current.querySelectorAll<HTMLElement>("input, textarea, button:not([disabled])");
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/absences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          studentId,
          reason: reason.trim() || undefined,
          kind,
          lateMinutes: kind === "LATE" && minutes ? Number(minutes) : undefined,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Couldn't report the absence. Please try again.");
        return;
      }
      setOpen(false);
      startRefresh(() => router.refresh());
    } catch {
      setError("Couldn't reach the centre. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (reported || notice) return <AbsenceReported variant={variant} notice={reported ? null : notice} />;
  if (refreshing) return <span role="status" className={DONE[variant]}>Saving…</span>;
  const kinds: AbsenceKind[] = online ? ["ABSENT", "LATE", "ONLINE"] : ["ABSENT", "LATE"];

  return (
    <>
      <button ref={trigger} type="button" className={TRIGGER[variant]} aria-haspopup="dialog" aria-label={`Absent or late: ${sessionLabel}`} onClick={() => setOpen(true)}>
        Absent or late?
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={close}>
          <div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-title`}
            aria-describedby={`${id}-desc`}
            onKeyDown={onKeyDown}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col gap-4 rounded-card bg-white p-6 text-left text-ink shadow-popover dark:bg-gray-800 dark:text-white"
          >
            <h2 id={`${id}-title`} className="flex items-center gap-2 text-lg font-semibold">
              <CalendarX className="h-5 w-5 text-[#4E43B8] dark:text-indigo-300" aria-hidden="true" />
              Can&apos;t make it as planned?
            </h2>
            <p id={`${id}-desc`} className="text-sm text-ink-2 dark:text-gray-300">
              {sessionLabel}. Their tutor will be told
              {kind === "ABSENT" ? `, and a catch-up will be ready for ${childName} afterwards.` : "."}
            </p>
            <fieldset className="flex flex-col gap-2">
              <legend className={labelClass}>{childName} will be</legend>
              {kinds.map((k, i) => (
                <label key={k} className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    ref={i === 0 ? field : undefined}
                    type="radio"
                    name={`${id}-kind`}
                    value={k}
                    checked={kind === k}
                    onChange={() => setKind(k)}
                    className="h-4 w-4"
                  />
                  {KIND_LABEL[k]}
                </label>
              ))}
            </fieldset>
            {onlineNote && <p className="text-[13px] text-ink-2 dark:text-gray-300">{onlineNote}.</p>}
            {kind === "LATE" && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${id}-minutes`} className={labelClass}>
                  About how many minutes late? (optional)
                </label>
                <input
                  id={`${id}-minutes`}
                  type="number"
                  inputMode="numeric"
                  min={LATE_MINUTES_MIN}
                  max={LATE_MINUTES_MAX}
                  step={5}
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  className={inputClass}
                />
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-reason`} className={labelClass}>
                Reason (optional)
              </label>
              <textarea
                id={`${id}-reason`}
                value={reason}
                maxLength={ABSENCE_REASON_MAX}
                rows={3}
                onChange={(e) => setReason(e.target.value)}
                className={inputClass}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-[#B42318] dark:text-red-300">
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className={secondaryButton} onClick={close} disabled={busy}>
                Cancel
              </button>
              <button type="button" className={primaryButton} onClick={submit} disabled={busy}>
                {busy ? "Sending…" : kind === "ABSENT" ? "Report absence" : "Tell the tutor"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

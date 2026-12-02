"use client";
// @featuretrace:rewards — "Give a star" on the tutor's student page: a reason (effort, strategy, checking, helping) and an optional note.
// Layer: frontend
// Data flow: reason + note → POST /api/v1/tutor-stars (validateStar, centre-scoped, audited) → router.refresh (recognition history updates)
// Related: lib/rewards/stars.ts
//          app/api/v1/tutor-stars/route.ts
//          app/dashboard/tutor/students/[studentId]/page.tsx
import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { StarReason } from "@prisma/client";
import { Loader2, Star } from "lucide-react";
import { STAR_REASONS } from "@/lib/rewards/stars";

export default function GiveStar({ studentId, studentName }: { studentId: string; studentName: string }) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<StarReason | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState("");
  const [pending, start] = useTransition();

  const send = () =>
    start(async () => {
      setError(null);
      const res = await fetch("/api/v1/tutor-stars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, reason, note }),
      }).catch(() => null);
      if (!res?.ok) {
        setError(((await res?.json().catch(() => ({}))) as { error?: string } | undefined)?.error ?? "Couldn't give the star. Try again.");
        return;
      }
      setDone(`Star given: ${STAR_REASONS.find((r) => r.value === reason)?.label ?? "star"}.`);
      setOpen(false);
      setReason(null);
      setNote("");
      router.refresh();
    });

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => {
          setOpen((o) => !o);
          setDone("");
        }}
        className="inline-flex min-h-10 items-center gap-2 rounded-[10px] border border-line-hover bg-white px-3.5 text-sm font-medium text-ink hover:border-ink-3 [@media(pointer:coarse)]:min-h-11 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
      >
        <Star className="h-4 w-4 text-owl" aria-hidden="true" />
        Give a star
      </button>
      <p role="status" className="sr-only">
        {done}
      </p>
      {done && !open && <p className="absolute right-0 top-full mt-1 whitespace-nowrap text-xs font-medium text-need-ok dark:text-green-300" aria-hidden="true">{done}</p>}
      {open && (
        <div id={`${id}-panel`} className="absolute right-0 top-full z-20 mt-2 flex w-[300px] max-w-[calc(100vw-32px)] flex-col gap-3 rounded-card border border-line bg-white p-4 shadow-popover dark:border-gray-700 dark:bg-gray-800">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-semibold text-ink dark:text-white">Recognise {studentName} for</legend>
            <div className="grid grid-cols-2 gap-1.5">
              {STAR_REASONS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  aria-pressed={reason === r.value}
                  onClick={() => setReason(r.value)}
                  className={`min-h-10 rounded-lg border px-2 text-[13px] [@media(pointer:coarse)]:min-h-11 ${
                    reason === r.value ? "border-role-tutor bg-role-tutor text-white" : "border-line bg-white text-ink hover:border-line-hover dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor={`${id}-note`} className="text-[13px] font-medium text-ink-2 dark:text-gray-200">
              Note (optional)
            </label>
            <textarea
              id={`${id}-note`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              rows={2}
              placeholder="What exactly they did"
              className="mt-1 w-full rounded-[10px] border border-line px-3 py-2 text-sm text-ink placeholder:text-ink-3 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-need-help dark:text-red-300">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="min-h-10 rounded-[10px] px-3 text-sm text-ink-2 hover:text-ink [@media(pointer:coarse)]:min-h-11 dark:text-gray-300">
              Cancel
            </button>
            <button
              type="button"
              disabled={!reason || pending}
              onClick={send}
              className="inline-flex min-h-10 items-center gap-2 rounded-[10px] bg-[var(--role-ink,#1C2430)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 [@media(pointer:coarse)]:min-h-11 dark:bg-white dark:text-ink"
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Give star
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

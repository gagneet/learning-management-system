"use client";
// @featuretrace:lesson-plans — LP-5: the Copy to my centre and Use the platform version buttons.
// Layer: frontend
// Data flow: button → POST/DELETE /api/v1/lessons/[lessonId]/centre-copy → the copy's (or platform lesson's) page (centre-scoped)
// Related: app/api/v1/lessons/[lessonId]/centre-copy/route.ts
//          app/admin/assessments/[levelId]/lessons/[lessonId]/page.tsx
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FormMessage } from "@/components/ui/Banner";
import { ConfirmButton } from "@/components/ui/ConfirmButton";

const BUTTON = "rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:bg-paper disabled:opacity-50 dark:border-gray-600 dark:text-white";

/** `kind` copy: lessonId = the platform lesson. revert: lessonId = the centre's own lesson; `back` = where to go after. */
export default function CentreLessonActions({ kind, lessonId, levelHref, label, confirmText }: {
  kind: "copy" | "revert";
  lessonId: string;
  levelHref: string;
  label: string;
  confirmText?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/v1/lessons/${lessonId}/centre-copy`, { method: kind === "copy" ? "POST" : "DELETE" }).catch(() => null);
    const body: { error?: string; lessonId?: string; platformId?: string | null } = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    // 409: the centre already has a copy; open it.
    const next = kind === "copy" ? body.lessonId : body.platformId;
    if (res && (res.ok || res.status === 409) && (next || kind === "revert")) {
      router.push(next ? `${levelHref}/lessons/${next}` : levelHref);
      router.refresh();
      return;
    }
    setError(body.error ?? "Couldn't do that. Try again.");
  }

  return (
    <span className="inline-flex items-center gap-2">
      {confirmText ? (
        <ConfirmButton question={confirmText} confirmLabel={`Yes, ${label.charAt(0).toLowerCase()}${label.slice(1)}`} onConfirm={run} disabled={busy} className={BUTTON}>
          {busy ? "Working…" : label}
        </ConfirmButton>
      ) : (
        <button type="button" className={BUTTON} disabled={busy} onClick={run}>{busy ? "Working…" : label}</button>
      )}
      <FormMessage>{error}</FormMessage>
    </span>
  );
}

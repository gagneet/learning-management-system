"use client";
// @featuretrace:session-report — WF-3f: Centre Settings switch "review session reports before families see them".
// Layer: frontend
// Data flow: admin settings page → PUT /api/academic/centre-settings/session-reports (centre-scoped)
// Related: app/api/academic/centre-settings/session-reports/route.ts
//          app/admin/settings/page.tsx
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SaveBar, primaryButton } from "@/components/templates";
import { SaveStatus, type SaveState } from "@/components/templates/SaveStatus";
import { checkBox, checkHint, checkRow } from "@/components/GamificationSettingsForm";
import { centreQuery } from "@/lib/tenancy";

export default function ReviewReportsForm({ initial, centreId }: { initial: boolean; centreId?: string }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const res = await fetch(`/api/academic/centre-settings/session-reports${centreQuery(centreId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewSessionReports: on }),
    }).catch(() => null);
    const json = (await res?.json().catch(() => ({}))) as { error?: string } | undefined;
    if (!res?.ok) {
      setStatus({ kind: "error", message: json?.error ?? "Could not save settings" });
      return;
    }
    setStatus({ kind: "saved", message: "Report review saved." });
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className={checkRow}>
        <input type="checkbox" className={checkBox} checked={on} onChange={(e) => setOn(e.target.checked)} />
        <span>
          <span className="block text-sm font-medium">Review session reports before families see them</span>
          <span className={checkHint}>
            A supervisor reads each report, can edit the tutor&apos;s note, and sends it. Off: the report goes to the family
            as soon as the tutor saves the wrap-up.
          </span>
        </span>
      </label>
      <SaveBar status={<SaveStatus state={status} />}>
        <button type="submit" disabled={status.kind === "saving"} className={primaryButton}>
          {status.kind === "saving" ? "Saving…" : "Save report review"}
        </button>
      </SaveBar>
    </form>
  );
}

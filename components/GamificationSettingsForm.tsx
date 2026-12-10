"use client";
// @featuretrace:gamification — Admin switch: rewards on/off and prize shop on/off for this centre.
// Layer: frontend
// Data flow: this form → PUT /api/academic/centre-settings/gamification → Center.settings.gamification (centre-scoped)
// Related: app/admin/settings/page.tsx, lib/gamification-settings.ts
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { GamificationSettings } from "@/lib/gamification-settings";
import { SaveBar, primaryButton } from "@/components/templates";
import { SaveStatus, type SaveState } from "@/components/templates/SaveStatus";
import { centreQuery } from "@/lib/tenancy";

export const checkRow = "flex min-h-11 items-start gap-3 text-ink dark:text-white";
export const checkBox = "mt-0.5 h-5 w-5 shrink-0 rounded border-line-hover accent-[var(--role,#0E7C86)]";
export const checkHint = "block text-[13px] text-ink-2 dark:text-gray-300";

export default function GamificationSettingsForm({ initial, centreId }: { initial: GamificationSettings; centreId?: string }) {
  const router = useRouter();
  const [values, setValues] = useState<GamificationSettings>(initial);
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const res = await fetch(`/api/academic/centre-settings/gamification${centreQuery(centreId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatus({ kind: "error", message: json.error ?? "Could not save settings" });
      return;
    }
    setStatus({ kind: "saved", message: "Rewards settings saved." });
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className={checkRow}>
        <input
          type="checkbox"
          className={checkBox}
          checked={values.enabled}
          onChange={(e) => setValues((v) => ({ enabled: e.target.checked, prizeShop: e.target.checked && v.prizeShop }))}
        />
        <span>
          <span className="block text-sm font-medium">Show rewards (mastery points and badges)</span>
          <span className={checkHint}>
            When off, students and parents see no mastery points, badges or prizes, staff cannot award them, and no badges
            are earned while it is off.
          </span>
        </span>
      </label>
      <label className={checkRow}>
        <input
          type="checkbox"
          className={checkBox}
          checked={values.prizeShop}
          disabled={!values.enabled}
          onChange={(e) => setValues((v) => ({ ...v, prizeShop: e.target.checked }))}
        />
        <span>
          <span className="block text-sm font-medium">Prize shop (students spend mastery points on prizes)</span>
          <span className={checkHint}>
            Off by default. Research suggests prizes work best when occasional and given by the tutor, not bought from a price list.
          </span>
        </span>
      </label>
      <SaveBar status={<SaveStatus state={status} />}>
        <button type="submit" disabled={status.kind === "saving"} className={primaryButton}>
          {status.kind === "saving" ? "Saving…" : "Save rewards settings"}
        </button>
      </SaveBar>
    </form>
  );
}

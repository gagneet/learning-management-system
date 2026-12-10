"use client";
// @featuretrace:centre-privacy — Admin checkbox: may parents read their child's help requests?
// Layer: frontend
// Data flow: this form → PUT /api/academic/centre-settings/privacy → Center.settings.privacy (centre-scoped)
// Related: app/admin/settings/page.tsx, lib/centre-privacy.ts
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { PrivacySettings } from "@/lib/centre-privacy";
import { SaveBar, primaryButton } from "@/components/templates";
import { SaveStatus, type SaveState } from "@/components/templates/SaveStatus";
import { checkBox, checkHint, checkRow } from "@/components/GamificationSettingsForm";
import { centreQuery } from "@/lib/tenancy";

export default function PrivacySettingsForm({ initial, centreId }: { initial: PrivacySettings; centreId?: string }) {
  const router = useRouter();
  const [on, setOn] = useState(initial.parentsSeeHelpRequests);
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const res = await fetch(`/api/academic/centre-settings/privacy${centreQuery(centreId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parentsSeeHelpRequests: on }),
    });
    const json = (await res.json()) as { error?: string };
    setStatus(res.ok ? { kind: "saved", message: "Privacy settings saved." } : { kind: "error", message: json.error ?? "Could not save settings" });
    if (res.ok) router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className={checkRow}>
        <input type="checkbox" className={checkBox} checked={on} onChange={(e) => setOn(e.target.checked)} />
        <span>
          <span className="block text-sm font-medium">Parents can see their child&apos;s help requests</span>
          <span className={checkHint}>
            Off by default: children ask for help more freely when it stays between them and the tutor. If you turn it on,
            tell families and students that parents can see these requests.
          </span>
        </span>
      </label>
      <SaveBar status={<SaveStatus state={status} />}>
        <button type="submit" disabled={status.kind === "saving"} className={primaryButton}>
          Save privacy settings
        </button>
      </SaveBar>
    </form>
  );
}

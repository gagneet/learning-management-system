"use client";
// @featuretrace:supervisor-money — Admin switch (D5): let centre supervisors see revenue, outstanding fees, invoices and transactions.
// Layer: frontend
// Data flow: this form → PUT /api/academic/centre-settings/supervisor-money → Center.settings.supervisorCanSeeMoney (centre-scoped)
// Related: app/admin/settings/page.tsx, lib/supervisor-money.ts
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SaveBar, primaryButton } from "@/components/templates";
import { SaveStatus, type SaveState } from "@/components/templates/SaveStatus";
import { checkBox, checkHint, checkRow } from "@/components/GamificationSettingsForm";
import { centreQuery } from "@/lib/tenancy";

export default function SupervisorMoneyForm({ initial, centreId }: { initial: boolean; centreId?: string }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const res = await fetch(`/api/academic/centre-settings/supervisor-money${centreQuery(centreId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ supervisorCanSeeMoney: on }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatus({ kind: "error", message: json.error ?? "Could not save settings" });
      return;
    }
    setStatus({ kind: "saved", message: "Supervisor access saved." });
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className={checkRow}>
        <input type="checkbox" className={checkBox} checked={on} onChange={(e) => setOn(e.target.checked)} />
        <span>
          <span className="block text-sm font-medium">Supervisors can see the centre&apos;s money</span>
          <span className={checkHint}>
            Adds revenue, outstanding fees and the revenue chart to the supervisor&apos;s overview, and lets them read invoices
            and transactions. They still can&apos;t create invoices, take payments or approve refunds.
          </span>
        </span>
      </label>
      <SaveBar status={<SaveStatus state={status} />}>
        <button type="submit" disabled={status.kind === "saving"} className={primaryButton}>
          {status.kind === "saving" ? "Saving…" : "Save supervisor access"}
        </button>
      </SaveBar>
    </form>
  );
}

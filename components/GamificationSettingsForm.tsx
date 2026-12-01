"use client";
// @featuretrace:gamification — Admin switch: rewards on/off and prize shop on/off for this centre.
// Layer: frontend
// Data flow: this form → PUT /api/academic/centre-settings/gamification → Center.settings.gamification (centre-scoped)
// Related: app/admin/settings/page.tsx, lib/gamification-settings.ts
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { GamificationSettings } from "@/lib/gamification-settings";

export default function GamificationSettingsForm({ initial }: { initial: GamificationSettings }) {
  const router = useRouter();
  const [values, setValues] = useState<GamificationSettings>(initial);
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "saved" | "error"; message?: string }>({ kind: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const res = await fetch("/api/academic/centre-settings/gamification", {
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

  const box = "mt-1 h-5 w-5 shrink-0 rounded border-gray-400 text-blue-600 focus:ring-2 focus:ring-blue-500";
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <label className="flex min-h-11 items-start gap-3 text-gray-900 dark:text-white">
        <input
          type="checkbox"
          className={box}
          checked={values.enabled}
          onChange={(e) => setValues((v) => ({ enabled: e.target.checked, prizeShop: e.target.checked && v.prizeShop }))}
        />
        <span>
          <span className="block font-medium">Show rewards (XP, levels and badges)</span>
          <span className="block text-sm text-gray-600 dark:text-gray-400">
            When off, students and parents see no XP, levels, badges or prizes, and staff cannot award them. XP is still
            recorded, so switching back on loses nothing.
          </span>
        </span>
      </label>
      <label className="flex min-h-11 items-start gap-3 text-gray-900 dark:text-white">
        <input
          type="checkbox"
          className={box}
          checked={values.prizeShop}
          disabled={!values.enabled}
          onChange={(e) => setValues((v) => ({ ...v, prizeShop: e.target.checked }))}
        />
        <span>
          <span className="block font-medium">Prize shop (students spend XP on prizes)</span>
          <span className="block text-sm text-gray-600 dark:text-gray-400">
            Off by default. Research suggests prizes work best when occasional and given by the tutor, not bought from a price list.
          </span>
        </span>
      </label>
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={status.kind === "saving"}
          className="min-h-11 rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {status.kind === "saving" ? "Saving…" : "Save rewards settings"}
        </button>
        {status.message && (
          <p role={status.kind === "error" ? "alert" : "status"} className={status.kind === "error" ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400"}>
            {status.message}
          </p>
        )}
      </div>
    </form>
  );
}

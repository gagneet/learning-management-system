"use client";
// @featuretrace:centre-privacy — Admin checkbox: may parents read their child's help requests?
// Layer: frontend
// Data flow: this form → PUT /api/academic/centre-settings/privacy → Center.settings.privacy (centre-scoped)
// Related: app/admin/settings/page.tsx, lib/centre-privacy.ts
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { PrivacySettings } from "@/lib/centre-privacy";

export default function PrivacySettingsForm({ initial }: { initial: PrivacySettings }) {
  const router = useRouter();
  const [on, setOn] = useState(initial.parentsSeeHelpRequests);
  const [status, setStatus] = useState<{ error: boolean; message: string } | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await fetch("/api/academic/centre-settings/privacy", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parentsSeeHelpRequests: on }),
    });
    const json = (await res.json()) as { error?: string };
    setStatus(res.ok ? { error: false, message: "Privacy settings saved." } : { error: true, message: json.error ?? "Could not save settings" });
    if (res.ok) router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <label className="flex min-h-11 items-start gap-3 text-gray-900 dark:text-white">
        <input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={on} onChange={(e) => setOn(e.target.checked)} />
        <span>
          <span className="block font-medium">Parents can see their child&apos;s help requests</span>
          <span className="block text-sm text-gray-600 dark:text-gray-400">
            Off by default: children ask for help more freely when it stays between them and the tutor. If you turn it on,
            tell families and students that parents can see these requests.
          </span>
        </span>
      </label>
      <div className="flex items-center gap-4">
        <button type="submit" className="min-h-11 rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700">
          Save privacy settings
        </button>
        {status && (
          <p role={status.error ? "alert" : "status"} className={status.error ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400"}>
            {status.message}
          </p>
        )}
      </div>
    </form>
  );
}
